import { loadPagedItems, type PagedItems } from "../../../api/loadPagedItems";
import type { Event } from "./events";

const cacheDuration = 30_000;
let cachedCatalog: { items: Event[]; expiresAt: number } | undefined;
let pendingCatalog: Promise<Event[]> | undefined;

type EventPage = PagedItems<Event>;

export class EventRequestError extends Error {
  constructor(
    readonly status: number,
    message = status === 403 ? "Verify your email and check that you have permission for this action." : `Events API returned ${status}`,
  ) {
    super(message);
  }
}

function loadAllEventPages(path: string, options?: RequestInit) {
  return loadPagedItems<Event>(async (page, pageSize) => {
    const response = await fetch(
      `${path}?page=${page}&pageSize=${pageSize}`,
      options,
    );
    if (!response.ok) throw new EventRequestError(response.status);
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

  const request = loadAllEventPages("/api/events")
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
  const response = await fetch(
    `/api/events/active?page=1&pageSize=${limit}`,
    {
      signal,
    },
  );
  if (!response.ok) throw new EventRequestError(response.status);

  const { items }: EventPage = await response.json();
  return items;
}

export function loadMyEvents(accessToken: string, signal: AbortSignal) {
  return loadAllEventPages("/api/events/my", {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal,
  });
}

function invalidateCatalog() {
  cachedCatalog = undefined;
  pendingCatalog = undefined;
}

export async function createEvent(
  event: Pick<
    Event,
    "title" | "description" | "category" | "location" | "beginAt" | "endAt"
  >,
  accessToken: string,
) {
  const response = await fetch("/api/events", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(event),
  });
  if (!response.ok) {
    const problem: { errors?: string[] } | null = await response
      .json()
      .catch(() => null);
    const message =
      response.status === 401
        ? "Your session expired. Log in again to publish."
        : response.status === 403
          ? "Confirm your email before publishing an event."
          : Array.isArray(problem?.errors) && problem.errors.length
          ? problem.errors.join(" ")
          : "Unable to publish this event. Please try again.";
    throw new EventRequestError(response.status, message);
  }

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
  const response = await fetch(
    `/api/events/${encodeURIComponent(id)}/organizers`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ organizers }),
    },
  );
  if (!response.ok) throw new EventRequestError(response.status);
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
  const response = await fetch(
    `/api/events/${encodeURIComponent(id)}/image`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${accessToken}` },
      body,
    },
  );
  if (!response.ok) throw new EventRequestError(response.status);
  invalidateCatalog();
}

export async function deleteEvent(id: string, accessToken: string) {
  const response = await fetch(
    `/api/events/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!response.ok) throw new EventRequestError(response.status);

  invalidateCatalog();
}

export async function loadEventDetails(
  id: string,
  signal: AbortSignal,
): Promise<Event | null> {
  const response = await fetch(
    `/api/events/${encodeURIComponent(id)}`,
    {
      signal,
    },
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new EventRequestError(response.status);
  return response.json();
}

export async function updateEvent(
  id: string,
  changes: Partial<
    Pick<
      Event,
      "title" | "description" | "category" | "location" | "beginAt" | "endAt"
    >
  >,
  accessToken: string,
): Promise<Event> {
  const response = await fetch(
    `/api/events/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(changes),
    },
  );
  if (!response.ok) {
    const problem: { errors?: string[]; detail?: string } | null =
      await response.json().catch(() => null);
    throw new EventRequestError(
      response.status,
      response.status === 403
        ? "Verify your email and check that this event belongs to your account."
        : problem?.errors?.join(" ") ||
            problem?.detail ||
            "Unable to save the event.",
    );
  }
  invalidateCatalog();
  return response.json();
}

export async function removeEventImage(id: string, accessToken: string) {
  const response = await fetch(
    `/api/events/${encodeURIComponent(id)}/image`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!response.ok)
    throw new EventRequestError(
      response.status,
      "Unable to remove the event photo.",
    );
  invalidateCatalog();
}
