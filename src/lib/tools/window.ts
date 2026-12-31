import { normalizeUrl } from "@/lib/slug";

export type When = { date: string; time: string; timeZone: string };

export const TIME_ZONES = [
  ["UTC", "UTC"],
  ["America/Los_Angeles", "Los Angeles"],
  ["America/Denver", "Denver"],
  ["America/Chicago", "Chicago"],
  ["America/New_York", "New York"],
  ["America/Sao_Paulo", "São Paulo"],
  ["Europe/London", "London"],
  ["Europe/Berlin", "Berlin, Paris, Madrid"],
  ["Africa/Lagos", "Lagos"],
  ["Europe/Istanbul", "Istanbul"],
  ["Asia/Dubai", "Dubai"],
  ["Asia/Kolkata", "India"],
  ["Asia/Jakarta", "Jakarta, Bangkok"],
  ["Asia/Singapore", "Singapore, Manila"],
  ["Asia/Tokyo", "Tokyo, Seoul"],
  ["Australia/Sydney", "Sydney"],
  ["Pacific/Auckland", "Auckland"],
] as const;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const pad = (n: number) => String(n).padStart(2, "0");

// The clock in a time zone, held in a Date's UTC fields.
function wallClock(instant: Date, timeZone: string): Date {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return new Date(Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")));
}

// Null when the date or time is missing or impossible.
export function toInstant({ date, time, timeZone }: When): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const wall = new Date(`${date}T${time}:00Z`);
  if (Number.isNaN(wall.getTime()) || wall.toISOString().slice(0, 10) !== date) return null;
  if (wall.getUTCFullYear() < 1970) return null;
  try {
    const offsetAt = (ms: number) => wallClock(new Date(ms), timeZone).getTime() - ms;
    const guess = wall.getTime() - offsetAt(wall.getTime());
    return new Date(wall.getTime() - offsetAt(guess));
  } catch {
    return null;
  }
}

export function toFields(instant: Date, timeZone: string): { date: string; time: string } {
  const iso = wallClock(instant, timeZone).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

// "UTC", "EST", "CET" or "UTC+7".
export function zoneName(instant: Date, timeZone: string): string {
  if (timeZone === "UTC") return "UTC";
  const name = (locale: string) =>
    new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: "short" })
      .formatToParts(instant)
      .find((p) => p.type === "timeZoneName")?.value ?? "UTC";
  const found = [name("en-US"), name("en-GB"), name("en-AU")].find((n) => !/^GMT[+-]/.test(n));
  return found ?? name("en-US").replace("GMT", "UTC");
}

export function clock(instant: Date, timeZone: string): string {
  const d = wallClock(instant, timeZone);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function dayName(instant: Date, timeZone: string, long: boolean): string {
  const d = wallClock(instant, timeZone);
  const month = MONTHS[d.getUTCMonth()];
  return long
    ? `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${month}`
    : `${d.getUTCDate()} ${month.slice(0, 3)}`;
}

// "24 Nov, 02:00 to 03:00 UTC", with both days when it runs past midnight.
export function formatWindow(start: Date, end: Date, timeZone: string, long: boolean): string {
  const [from, to] = [dayName(start, timeZone, long), dayName(end, timeZone, long)];
  const [fromZone, toZone] = [zoneName(start, timeZone), zoneName(end, timeZone)];
  const first = `${from}, ${clock(start, timeZone)}${fromZone === toZone ? "" : ` ${fromZone}`}`;
  return `${first} to ${from === to ? "" : `${to}, `}${clock(end, timeZone)} ${toZone}`;
}

// "03:00 UTC", plus the day when it differs from the day the work started.
export function formatTime(instant: Date, timeZone: string, sameDayAs: Date): string {
  const text = `${clock(instant, timeZone)} ${zoneName(instant, timeZone)}`;
  const day = dayName(instant, timeZone, false);
  return day === dayName(sameDayAs, timeZone, false) ? text : `${text} on ${day}`;
}

// "15 minutes", "an hour", "2 hours", "a day"
export function durationWords(minutes: number): string {
  if (minutes === 60) return "an hour";
  if (minutes === 1440) return "a day";
  if (minutes % 1440 === 0) return `${minutes / 1440} days`;
  if (minutes % 60 === 0) return `${minutes / 60} hours`;
  return minutes < 60 ? `${minutes} minutes` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export const DURATIONS = [15, 30, 45, 60, 120, 180, 240, 360, 480, 720, 1440];

export const cleanText = (value: string) => value.replace(/\s+/g, " ").trim();

export const cleanLink = (value: string) => normalizeUrl(value) ?? "";
