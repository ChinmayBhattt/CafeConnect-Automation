import crypto from "crypto";
import { CAFE_TIMEZONE } from "./constants";

/**
 * Prevents spreadsheet formula injection.
 * Used in tandem with Google Sheets valueInputOption: "RAW".
 */
export function sanitizeCell(value: unknown, allowLeadingPlus = false): string {
  const str = String(value ?? "").trim();
  if (!str) return "";

  const first = str[0];
  if (first === "=" || first === "@" || first === "\t" || first === "\r" || first === "\n") {
    return `'${str}`;
  }
  if ((first === "+" && !allowLeadingPlus) || first === "-") {
    return `'${str}`;
  }
  return str;
}

/**
 * Safely escapes a value for CSV download (RFC 4180 + formula neutralization).
 */
export function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? "");
  const neutralized = /^[=+\-@\t\r]/.test(raw) && !/^\+\d[\d\s-]*$/.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Normalizes a mobile number to E.164 format (e.g., +919876543210).
 */
export function normalizeMobile(input: string, defaultCountryCode = "+91"): string {
  const trimmed = input.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");

  if (!digits || digits.length < 7 || digits.length > 15) {
    throw new Error("Please enter a valid mobile number (7 to 15 digits).");
  }

  const normalizedDefaultCC = `+${defaultCountryCode.replace(/\D/g, "") || "91"}`;

  if (hasPlus) {
    return `+${digits}`;
  }

  // Handle common Indian 10-digit mobile numbers or leading 0
  if (digits.length === 10) {
    return `${normalizedDefaultCC}${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return `${normalizedDefaultCC}${digits.slice(1)}`;
  }

  return `+${digits}`;
}

/**
 * Returns WhatsApp Cloud API format (digits only, no leading +).
 */
export function toWhatsAppRecipient(e164Mobile: string): string {
  return e164Mobile.replace(/\D/g, "");
}

/**
 * Returns current date in cafe timezone (default Asia/Kolkata / IST) as YYYY-MM-DD.
 */
export function getTodayInCafeTimezone(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CAFE_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

export function getCurrentYearInCafeTimezone(date: Date = new Date()): string {
  return getTodayInCafeTimezone(date).slice(0, 4);
}

/**
 * Checks whether a YYYY-MM-DD date string matches today's month & day in cafe timezone.
 */
export function isBirthdayToday(dob: string, today = getTodayInCafeTimezone()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return false;
  return dob.slice(5, 10) === today.slice(5, 10);
}

/**
 * Days until next birthday (0 for today, 1..365 otherwise).
 */
export function daysUntilBirthday(dob: string, today = getTodayInCafeTimezone()): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return 999;

  const [ty, tm, td] = today.split("-").map(Number);
  const [, bm, bd] = dob.split("-").map(Number);

  const todayUtc = Date.UTC(ty, tm - 1, td);
  let nextBdayUtc = Date.UTC(ty, bm - 1, bd);

  // Handle Feb 29 on non-leap years as Feb 28
  if (bm === 2 && bd === 29) {
    const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    if (!isLeap(ty)) {
      nextBdayUtc = Date.UTC(ty, 1, 28);
    }
  }

  if (nextBdayUtc < todayUtc) {
    const nextYear = ty + 1;
    if (bm === 2 && bd === 29) {
      const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      nextBdayUtc = Date.UTC(nextYear, isLeap(nextYear) ? 1 : 1, isLeap(nextYear) ? 29 : 28);
    } else {
      nextBdayUtc = Date.UTC(nextYear, bm - 1, bd);
    }
  }

  return Math.round((nextBdayUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

export function generateId(prefix: string): string {
  const random = crypto.randomBytes(4).toString("hex").toUpperCase();
  const ts = Date.now().toString(36).toUpperCase();
  return `${prefix}-${ts}-${random}`;
}

/**
 * Generates an easy-to-read, unique coupon code like CAFE-W-7K2M9Q or CAFE-B-4P8X3N.
 */
export function generateCouponCode(type: "Welcome Coupon" | "Birthday Coupon"): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // excludes O,0,I,1
  const bytes = crypto.randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  const tag = type === "Welcome Coupon" ? "WEL" : "BDY";
  return `CC-${tag}-${suffix}`;
}

/**
 * Formats an error safely for client responses without leaking secrets or stack traces.
 */
export function getSafeErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

/**
 * In-process async keyed mutex lock to prevent concurrent duplicate operations
 * (double registration, double coupon redemption, double birthday automation).
 */
const activeLocks = new Map<string, Promise<unknown>>();

export async function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const previous = activeLocks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });

  const chained = previous.then(() => current);
  activeLocks.set(key, chained);

  try {
    await previous;
    return await fn();
  } finally {
    release();
    if (activeLocks.get(key) === chained) {
      activeLocks.delete(key);
    }
  }
}

/**
 * Simple in-memory sliding-window rate limiter.
 */
const rateLimitStore = new Map<string, { timestamps: number[] }>();

export function checkRateLimit(
  identifier: string,
  limit = 30,
  windowMs = 60_000
): { allowed: boolean; remaining: number; resetInMs: number } {
  const now = Date.now();
  const entry = rateLimitStore.get(identifier) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => now - ts < windowMs);

  if (entry.timestamps.length >= limit) {
    const oldest = entry.timestamps[0];
    return {
      allowed: false,
      remaining: 0,
      resetInMs: Math.max(0, windowMs - (now - oldest)),
    };
  }

  entry.timestamps.push(now);
  rateLimitStore.set(identifier, entry);

  // Light cleanup to prevent unbounded growth
  if (rateLimitStore.size > 5000) {
    for (const [k, v] of rateLimitStore.entries()) {
      const fresh = v.timestamps.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) rateLimitStore.delete(k);
      else v.timestamps = fresh;
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - entry.timestamps.length),
    resetInMs: windowMs,
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "local";
}

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
