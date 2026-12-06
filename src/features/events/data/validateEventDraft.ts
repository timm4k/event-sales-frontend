import type { EventDraft } from "./eventDraft";
import { kyivMinute, validDateTime } from "./eventDates";

const requiredFields = [
  ["title", "Event name"],
  ["location", "Location"],
  ["description", "Description"],
  ["beginAt", "Start date and time"],
] as const;

export function validateEventDraft(draft: EventDraft) {
  const next = {
    ...draft,
    title: draft.title.trim(),
    beginAt: draft.beginAt.trim(),
    endAt: draft.endAt.trim(),
    location: draft.location.trim(),
    organizers: draft.organizers.trim(),
    description: draft.description.trim(),
  };

  const missing = requiredFields.filter(([field]) => !next[field]);
  const invalidDate = Boolean(next.beginAt && !validDateTime(next.beginAt));
  const pastDate =
    !invalidDate &&
    Boolean(next.beginAt) &&
    next.beginAt.replace(" ", "T") < kyivMinute();
  const invalidEnd = Boolean(next.endAt &&
    (!validDateTime(next.endAt) || (next.beginAt && next.endAt <= next.beginAt)));
  const invalidFields = new Set(missing.map(([field]) => field));
  if (invalidDate || pastDate || invalidEnd) invalidFields.add("beginAt");

  const details = [
    missing.length
      ? `Fill in: ${missing.map(([, label]) => label).join(", ")}.`
      : "",
    invalidDate ? "Enter the start time in HH:MM format, for example 12:30." : "",
    pastDate ? "The event date and time can’t be in the past." : "",
    invalidEnd ? "Enter a valid end time in HH:MM format after the start time." : "",
  ].filter(Boolean);
  return { draft: next, invalidFields: [...invalidFields], details: details.join(" ") };
}
