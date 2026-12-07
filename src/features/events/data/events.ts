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

export const categories = [
  "Music",
  "Technology",
  "Business",
  "Culture",
  "Sports",
  "Art",
  "Food",
  "Gaming",
];

export function eventPath(id: string) {
  return `/events/${encodeURIComponent(id)}`;
}

export function eventExpiry(event: Event) {
  return Date.parse(event.endAt ?? event.beginAt);
}

export function expiredEvents(items: readonly Event[], now: number) {
  return items
    .map((event) => ({ event, timestamp: eventExpiry(event) }))
    .filter(({ timestamp }) => timestamp <= now)
    .sort((left, right) => right.timestamp - left.timestamp)
    .map(({ event }) => event);
}

export function activeEventsByStart(items: readonly Event[], now: number) {
  return items
    .filter((event) => eventExpiry(event) > now)
    .sort(
      (left, right) => Date.parse(left.beginAt) - Date.parse(right.beginAt),
    );
}
