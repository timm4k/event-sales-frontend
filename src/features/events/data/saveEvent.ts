import { apiErrorMessage } from "../../../api/apiResponse";
import { kyivMinute } from "./eventDates";
import {
  clearLocalEventDraft,
  parseOrganizers,
  type EventDraft,
} from "./eventDraft";
import type { Event } from "./events";
import {
  createEvent,
  removeEventImage,
  updateEvent,
  updateEventOrganizers,
  uploadEventImage,
} from "./eventsApi";
import { createTicketOffer } from "./ordersApi";

export type ValidatedTicketOffer = {
  title: string;
  price: number;
  stock: number;
};

export function eventToDraft(event: Event): EventDraft {
  const localTime = (date: string) =>
    kyivMinute(new Date(date)).replace("T", " ");
  return {
    title: event.title,
    category: event.category,
    location: event.location,
    description: event.description,
    organizers: event.organizers.join(", "),
    beginAt: localTime(event.beginAt),
    endAt: event.endAt ? localTime(event.endAt) : "",
    photo: event.image?.lg ?? event.imageUrl ?? "",
    tickets: [],
  };
}

export async function updateExistingEvent({
  existing,
  original,
  next,
  beginAt,
  endAt,
  accessToken,
}: {
  existing: Event;
  original: EventDraft;
  next: EventDraft;
  beginAt: string;
  endAt: string | null;
  accessToken: string;
}) {
  const id = existing.id;
  const organizers = parseOrganizers(next.organizers);
  const changes = {
    title: next.title !== original.title ? next.title : undefined,
    description:
      next.description !== original.description ? next.description : undefined,
    category: next.category !== original.category ? next.category : undefined,
    location: next.location !== original.location ? next.location : undefined,
    beginAt: next.beginAt !== original.beginAt ? beginAt : undefined,
    endAt: next.endAt !== original.endAt ? endAt : undefined,
  };
  if (Object.values(changes).some((value) => value !== undefined)) {
    const updated = await updateEvent(id, changes, accessToken);
    if (changes.endAt === null && updated.endAt) {
      throw new Error("The API did not remove the end time.");
    }
  }
  if (next.organizers !== original.organizers) {
    await updateEventOrganizers(id, organizers, accessToken);
  }
  if (next.photo !== original.photo) {
    if (next.photo) await uploadEventImage(id, next.photo, accessToken);
    else await removeEventImage(id, accessToken);
  }
}

export async function publishNewEvent({
  next,
  beginAt,
  endAt,
  offers,
  accessToken,
  onCreated,
}: {
  next: EventDraft;
  beginAt: string;
  endAt: string | null;
  offers: readonly ValidatedTicketOffer[];
  accessToken: string;
  onCreated: (id: string) => void;
}) {
  const organizers = parseOrganizers(next.organizers);
  const id = await createEvent(
    {
      title: next.title,
      description: next.description,
      category: next.category,
      location: next.location,
      beginAt,
      endAt: endAt ?? undefined,
    },
    accessToken,
  );
  onCreated(id);
  clearLocalEventDraft();

  const missing: string[] = [];
  for (const ticket of offers) {
    try {
      await createTicketOffer(
        id,
        ticket.price,
        ticket.stock,
        accessToken,
        ticket.title,
      );
    } catch (error) {
      missing.push(
        `“${ticket.title}” could not be added. ${apiErrorMessage(error, "Check My events before retrying.")}`,
      );
    }
  }
  if (organizers.length) {
    try {
      await updateEventOrganizers(id, organizers, accessToken);
    } catch {
      missing.push("The organizers could not be saved.");
    }
  }
  if (next.photo) {
    try {
      await uploadEventImage(id, next.photo, accessToken);
    } catch {
      missing.push("The photo could not be saved.");
    }
  }

  return { id, missing };
}
