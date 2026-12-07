import type { EventDraft } from "./eventDraft";
import { kyivDateTimeToIso, validDateTime } from "./eventDates";

const requiredFields = [
  ["title", "Event name"],
  ["location", "Location"],
  ["description", "Description"],
  ["beginAt", "Start date and time"],
] as const;

export const eventFieldLimits = {
  title: 120,
  location: 160,
  organizers: 500,
  description: 2000,
} as const;

const limitedFields = [
  ["title", "Event name"],
  ["location", "Location"],
  ["organizers", "Organizers"],
  ["description", "Description"],
] as const;

export function validateEventDraft(
  draft: EventDraft,
  publishing = false,
  originalStart?: string,
) {
  const next = {
    ...draft,
    title: draft.title.trim(),
    beginAt: draft.beginAt.trim(),
    endAt: draft.endAt.trim(),
    location: draft.location.trim(),
    organizers: draft.organizers.trim(),
    description: draft.description.trim(),
  };

  const fields = publishing
    ? [...requiredFields, ["category", "Category"] as const]
    : requiredFields;
  const missing = fields.filter(([field]) => !next[field]);
  const beginAt = validDateTime(next.beginAt)
    ? kyivDateTimeToIso(next.beginAt)
    : null;
  const endAt = validDateTime(next.endAt)
    ? kyivDateTimeToIso(next.endAt)
    : null;
  const invalidDate = Boolean(next.beginAt && !beginAt);
  const pastDate = Boolean(
    beginAt &&
    next.beginAt !== originalStart &&
    Date.parse(beginAt) <= Date.now(),
  );
  const invalidEnd = Boolean(
    next.endAt && (!endAt || (beginAt && endAt <= beginAt)),
  );
  const tooLong = limitedFields.filter(
    ([field]) => next[field].length > eventFieldLimits[field],
  );
  const invalidFields = new Set<keyof EventDraft>(
    [...missing, ...tooLong].map(([field]) => field),
  );
  if (invalidDate || pastDate || invalidEnd) invalidFields.add("beginAt");
  const details = [
    missing.length
      ? `Fill in: ${missing.map(([, label]) => label).join(", ")}.`
      : "",
    ...tooLong.map(
      ([field, label]) =>
        label + " must be " + eventFieldLimits[field] + " characters or fewer.",
    ),
    invalidDate
      ? "Enter the start time in HH:MM format, for example 12:30."
      : "",
    pastDate ? "The event date and time can’t be in the past." : "",
    invalidEnd ? "Enter an end date and time after the start." : "",
  ].filter(Boolean);
  return {
    draft: next,
    beginAt,
    endAt,
    invalidFields: [...invalidFields],
    details: details.join(" "),
  };
}
