const eventTimeZone = "Europe/Kyiv";

const eventDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  timeZone: eventTimeZone,
});

const eventTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: eventTimeZone,
});

export function formatEventDate(beginAt: string) {
  const date = new Date(beginAt);
  return `${eventDate.format(date)} · ${eventTime.format(date)}`;
}

const orderDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: eventTimeZone,
});

export function formatOrderDate(value: string) {
  return orderDate.format(new Date(value));
}

const kyivDateTime = new Intl.DateTimeFormat("sv-SE", {
  timeZone: eventTimeZone,
  dateStyle: "short",
  timeStyle: "short",
  hourCycle: "h23",
});

export function kyivMinute(now = new Date()) {
  return kyivDateTime.format(now).replace(" ", "T");
}

export function validDateTime(value: string) {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) return false;
  const timestamp = value.replace(" ", "T");
  const date = new Date(timestamp + "Z");
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 16) === timestamp
  );
}

export function kyivDateTimeToIso(value: string) {
  const wallTime = value.replace(" ", "T");
  const wallTimestamp = Date.parse(wallTime + "Z");
  if (!Number.isFinite(wallTimestamp)) return null;

  let guess = wallTimestamp;
  for (let attempt = 0; attempt < 3; attempt++) {
    const date = new Date(guess);
    const localTime = kyivMinute(date);
    if (localTime === wallTime) return date.toISOString();
    guess += wallTimestamp - Date.parse(localTime + "Z");
  }

  return null;
}
