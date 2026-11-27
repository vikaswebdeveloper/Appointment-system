import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatInTimeZone } from "date-fns-tz";
import { BUSINESS_TZ } from "./config";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

export function fmtDate(d: Date | string, pattern = "EEE, d MMM yyyy") {
  return formatInTimeZone(new Date(d), BUSINESS_TZ, pattern);
}

export function fmtTime(d: Date | string) {
  return formatInTimeZone(new Date(d), BUSINESS_TZ, "h:mm a");
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

/** Unbiased random integer in [0, max) from the Web Crypto API (works on the server and in the browser). */
function randomInt(max: number) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do globalThis.crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % max;
}

export function bookingCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 8; i++) s += alphabet[randomInt(alphabet.length)];
  return `BK-${s}`;
}

export function initials(name?: string | null) {
  if (!name) return "U";
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LONG_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/**
 * Format a "YYYY-MM-DD" calendar date without Intl/locale data, so the server and every browser
 * produce exactly the same text (avoids hydration mismatches).
 * short: "Fri, 27 Nov 2026" (or "27 Nov 2026" without weekday); long: "Friday, 27 November 2026".
 */
export function formatDateString(date: string, style: "short" | "long" = "short", withWeekday = true) {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const day = style === "long" ? LONG_DAYS[wd] : SHORT_DAYS[wd];
  const month = style === "long" ? LONG_MONTHS[m - 1] : SHORT_MONTHS[m - 1];
  return `${withWeekday ? `${day}, ` : ""}${d} ${month} ${y}`;
}
