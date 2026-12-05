import eventRecords from "./events.mock.json";

export type Event = {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  beginAt: string;
  organizers: string[];
};

export const events: readonly Event[] = eventRecords;
export const categories = Array.from(
  new Set(events.map((event) => event.category)),
);

const eventDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  timeZone: "Europe/Kyiv",
});

const eventTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Kyiv",
});

export function formatEventDate(beginAt: string) {
  const date = new Date(beginAt);
  return `${eventDate.format(date)} · ${eventTime.format(date)}`;
}

export function eventPath(id: string) {
  return `/events/${encodeURIComponent(id)}`;
}
