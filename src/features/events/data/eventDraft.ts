const draftKey = "tiqora.eventDraft";

export type TicketDraft = { id: string; title: string; price: string; stock: string };

const emptyEventDraft = {
  title: "",
  category: "",
  beginAt: "",
  endAt: "",
  location: "",
  description: "",
  organizers: "",
  photo: "",
};

export type EventDraft = typeof emptyEventDraft & { tickets: TicketDraft[] };

function storageKey(profileId?: string) {
  return profileId
    ? `${draftKey}.profile:${encodeURIComponent(profileId)}`
    : draftKey;
}

export function loadEventDraft(profileId?: string): EventDraft {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(storageKey(profileId)) ?? "null",
    );
    if (!stored || typeof stored !== "object") return { ...emptyEventDraft, tickets: [] };

    const draft = { ...emptyEventDraft };
    for (const key of Object.keys(draft) as (keyof typeof emptyEventDraft)[]) {
      const value = (stored as Record<string, unknown>)[key];
      if (typeof value === "string") draft[key] = value;
    }
    draft.beginAt = draft.beginAt.replace("T", " ");
    draft.endAt = draft.endAt.replace("T", " ");
    const tickets = (stored as Record<string, unknown>).tickets;
    return {
      ...draft,
      tickets: Array.isArray(tickets) ? tickets.filter((row): row is TicketDraft =>
        row && ["id", "title", "price", "stock"].every((field) => typeof row[field] === "string"),
      ) : [],
    };
  } catch {
    return { ...emptyEventDraft, tickets: [] };
  }
}

export function saveEventDraft(draft: EventDraft, profileId?: string) {
  localStorage.setItem(storageKey(profileId), JSON.stringify(draft));
}
