import { isUpcoming } from "./eventDates";
import eventRecords from "./events.mock.json";

export type Event = {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  beginAt: string;
  endAt?: string | null;
  organizers: string[];
  imageUrl?: string | null;
  image?: {
    thumb: string;
    md: string;
    lg: string;
    width: number;
    height: number;
  } | null;
};

export const events: readonly Event[] = eventRecords;
export const categories = Array.from(
  new Set(events.map((event) => event.category)),
);

export function eventPath(id: string) {
  return `/events/${encodeURIComponent(id)}`;
}

export function upcomingEvents(items: readonly Event[], limit: number) {
  return eventsByStart(items, false).slice(0, limit);
}

export function expiredEvents(items: readonly Event[]) {
  return eventsByStart(items, true);
}

function eventsByStart(items: readonly Event[], expired: boolean) {
  const now = Date.now();
  const direction = expired ? -1 : 1;

  return items
    .map((event) => ({ event, timestamp: Date.parse(event.beginAt) }))
    .filter(({ timestamp }) => expired ? timestamp < now : isUpcoming(timestamp, now))
    .sort((left, right) => direction * (left.timestamp - right.timestamp))
    .map(({ event }) => event);
}
