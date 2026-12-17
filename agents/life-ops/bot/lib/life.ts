export type CalendarEvent = {
  id: string;
  title: string;
  startAt: string;
  endAt?: string;
  location?: string;
  notes?: string;
  createdAt: string;
};

export type LifeNote = {
  id: string;
  title: string;
  body: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

export const EVENTS_KEY = "life:events";
export const NOTES_KEY = "life:notes";

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export const TIME_ZONE = "Asia/Jerusalem";

const dateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFormat = new Intl.DateTimeFormat("he-IL", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** True when the string is an ISO-8601 date-time JavaScript can parse. */
export function isDateTime(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T/.test(value) && !Number.isNaN(Date.parse(value));
}

/** Calendar date (YYYY-MM-DD) in Israel for an instant, optionally shifted by whole days. */
export function localDate(at: Date | string = new Date(), offsetDays = 0): string {
  const time = typeof at === "string" ? Date.parse(at) : at.getTime();
  return dateFormat.format(new Date(time + offsetDays * 86_400_000));
}

/** Human-readable start time in Israel, for replies to the user. */
export function localTime(at: string): string {
  return timeFormat.format(new Date(at));
}
