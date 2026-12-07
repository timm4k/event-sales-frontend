import { invalidateTicketInventory } from "./ticketInventoryCache";
import { apiHeaders, ensureApiSuccess } from "../../../api/apiResponse";
import {
  loadPagedItems,
  pageUrl,
  type PagedItems,
} from "../../../api/loadPagedItems";
import type { Event } from "./events";

const cacheDuration = 30_000;
let cachedCatalog: { items: Event[]; expiresAt: number } | undefined;
let pendingCatalog: Promise<Event[]> | undefined;

const eventsEndpoint = "/api/events";
type EventFields = Pick<
  Event,
  "title" | "description" | "category" | "location" | "beginAt" | "endAt"
>;

export function eventApiPath(id: string) {
  return `${eventsEndpoint}/${encodeURIComponent(id)}`;
}

type EventPage = PagedItems<Event>;

const organizerErrors = {
  401: "Your session expired. Log in again.",
  403: "Verify your email and check that you have permission for this action.",
};

function loadAllEventPages(path: string, options?: RequestInit) {
  return loadPagedItems<Event>(path, async (url) => {
    const response = await fetch(url, options);
    await ensureApiSuccess(response, "Unable to load events.", organizerErrors);
    return response.json();
  });
}

export function getCachedCatalog() {
  return cachedCatalog && Date.now() < cachedCatalog.expiresAt
    ? cachedCatalog.items
    : undefined;
}

export function loadCatalog() {
  const cached = getCachedCatalog();
  if (cached) return Promise.resolve(cached);
  if (pendingCatalog) return pendingCatalog;

  const request = loadAllEventPages(eventsEndpoint)
    .then((items) => {
      if (pendingCatalog === request) {
        cachedCatalog = { items, expiresAt: Date.now() + cacheDuration };
      }
      return items;
    })
    .finally(() => {
      if (pendingCatalog === request) pendingCatalog = undefined;
    });
  pendingCatalog = request;
  return request;
}

export async function loadUpcomingEvents(limit: number, signal: AbortSignal) {
  const response = await fetch(pageUrl(`${eventsEndpoint}/active`, 1, limit), {
    signal,
  });
  await ensureApiSuccess(response, "Unable to load upcoming events.");

  const { items }: EventPage = await response.json();
  return items;
}

export function loadMyEvents(accessToken: string, signal: AbortSignal) {
  return loadAllEventPages(`${eventsEndpoint}/my`, {
    headers: apiHeaders(accessToken),
    signal,
  });
}

function invalidateCatalog() {
  cachedCatalog = undefined;
  pendingCatalog = undefined;
}

export async function createEvent(event: EventFields, accessToken: string) {
  const response = await fetch(eventsEndpoint, {
    method: "POST",
    headers: apiHeaders(accessToken, true),
    body: JSON.stringify(event),
  });
  await ensureApiSuccess(
    response,
    "Unable to publish this event. Please try again.",
    {
      ...organizerErrors,
      403: "Confirm your email before publishing an event.",
    },
  );
  invalidateCatalog();
  const { id }: { id?: string } = await response.json();
  if (!id)
    throw new Error(
      "The server did not return an event ID. Check My events before trying again.",
    );
  return id;
}

export async function updateEventOrganizers(
  id: string,
  organizers: string[],
  accessToken: string,
) {
  const response = await fetch(`${eventApiPath(id)}/organizers`, {
    method: "PATCH",
    headers: apiHeaders(accessToken, true),
    body: JSON.stringify({ organizers }),
  });
  await ensureApiSuccess(
    response,
    "Unable to save the organizers.",
    organizerErrors,
  );
  invalidateCatalog();
}

export async function uploadEventImage(
  id: string,
  dataUrl: string,
  accessToken: string,
) {
  const imageType = /^data:image\/(jpeg|png|webp);base64,/.exec(dataUrl)?.[1];
  if (!imageType) throw new Error("Invalid event photo");

  const photo = await (await fetch(dataUrl)).blob();
  const body = new FormData();
  body.append("file", photo, `event.${imageType}`);
  const response = await fetch(`${eventApiPath(id)}/image`, {
    method: "PUT",
    headers: apiHeaders(accessToken),
    body,
  });
  await ensureApiSuccess(
    response,
    "Unable to upload the event photo.",
    organizerErrors,
  );
  invalidateCatalog();
}

export async function deleteEvent(id: string, accessToken: string) {
  const response = await fetch(eventApiPath(id), {
    method: "DELETE",
    headers: apiHeaders(accessToken),
  });
  await ensureApiSuccess(
    response,
    "Unable to delete the event.",
    organizerErrors,
  );

  invalidateCatalog();
  invalidateTicketInventory();
}

export async function loadEventDetails(
  id: string,
  signal: AbortSignal,
): Promise<Event | null> {
  const response = await fetch(eventApiPath(id), {
    signal,
  });
  if (response.status === 404) return null;
  await ensureApiSuccess(
    response,
    "Unable to load this event.",
    organizerErrors,
  );
  return response.json();
}

export async function updateEvent(
  id: string,
  changes: Partial<EventFields>,
  accessToken: string,
): Promise<Event> {
  const response = await fetch(eventApiPath(id), {
    method: "PATCH",
    headers: apiHeaders(accessToken, true),
    body: JSON.stringify(changes),
  });
  await ensureApiSuccess(
    response,
    "Unable to save the event.",
    organizerErrors,
  );
  invalidateCatalog();
  if (changes.beginAt !== undefined || changes.endAt !== undefined)
    invalidateTicketInventory();
  return response.json();
}

export async function removeEventImage(id: string, accessToken: string) {
  const response = await fetch(`${eventApiPath(id)}/image`, {
    method: "DELETE",
    headers: apiHeaders(accessToken),
  });
  await ensureApiSuccess(
    response,
    "Unable to remove the event photo.",
    organizerErrors,
  );
  invalidateCatalog();
}
