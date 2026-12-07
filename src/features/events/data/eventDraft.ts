const draftKey = "tiqora.eventDraft";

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

export type EventDraft = typeof emptyEventDraft;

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
    if (!stored || typeof stored !== "object") return emptyEventDraft;

    const draft = { ...emptyEventDraft };
    for (const key of Object.keys(draft) as (keyof EventDraft)[]) {
      const value = (stored as Record<string, unknown>)[key];
      if (typeof value === "string") draft[key] = value;
    }
    draft.beginAt = draft.beginAt.replace("T", " ");
    draft.endAt = draft.endAt.replace("T", " ");
    return draft;
  } catch {
    return emptyEventDraft;
  }
}

export function saveEventDraft(draft: EventDraft, profileId?: string) {
  localStorage.setItem(storageKey(profileId), JSON.stringify(draft));
}
