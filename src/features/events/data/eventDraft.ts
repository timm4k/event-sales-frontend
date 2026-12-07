const draftKey = "tiqora.eventDraft";

export type TicketDraft = {
  id: string;
  title: string;
  price: string;
  stock: string;
};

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

export function parseOrganizers(value: string) {
  return value
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
}

export function loadEventDraft(): EventDraft {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(draftKey) ?? "null",
    );
    if (!stored || typeof stored !== "object")
      return { ...emptyEventDraft, tickets: [] };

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
      tickets: Array.isArray(tickets)
        ? tickets.filter(
            (row): row is TicketDraft =>
              row &&
              ["id", "title", "price", "stock"].every(
                (field) => typeof row[field] === "string",
              ),
          )
        : [],
    };
  } catch {
    return { ...emptyEventDraft, tickets: [] };
  }
}

export function saveEventDraft(draft: EventDraft) {
  localStorage.setItem(draftKey, JSON.stringify(draft));
}

export function clearLocalEventDraft() {
  try {
    localStorage.removeItem(draftKey);
  } catch {
    // browser storage can be unavailable after successful publish
  }
}
