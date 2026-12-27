import { format, isValid, parseISO } from "date-fns";

const pkrFormatter = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats a numeric amount as PKR currency.
 * @param {number|string|null|undefined} amount
 * @param {string} [currency="PKR"]
 * @returns {string}
 */
export function formatMoney(amount, currency = "PKR") {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) {
    return currency === "PKR" ? pkrFormatter.format(0) : `0.00 ${currency}`;
  }
  if (currency === "PKR") {
    return pkrFormatter.format(numeric);
  }
  try {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    return `${currency} ${numeric.toFixed(2)}`;
  }
}

/**
 * Shortens a 24-hex MongoDB ObjectId for compact display.
 * @param {string|null|undefined} id
 * @param {number} [tail=6]
 * @returns {string}
 */
export function shortId(id, tail = 6) {
  if (!id || typeof id !== "string") return "—";
  const trimmed = id.trim();
  if (trimmed.length <= tail + 2) return trimmed;
  return `…${trimmed.slice(-tail)}`;
}

/**
 * Parses an ISO date string or Date safely.
 * @param {string|Date|number|null|undefined} value
 * @returns {Date|null}
 */
export function safeDate(value) {
  if (!value) return null;
  if (value instanceof Date) return isValid(value) ? value : null;
  if (typeof value === "string") {
    const parsed = parseISO(value);
    if (isValid(parsed)) return parsed;
  }
  const fallback = new Date(value);
  return isValid(fallback) ? fallback : null;
}

/**
 * Formats a date as a readable short date (e.g., "Dec 26, 2026").
 * @param {string|Date|number|null|undefined} value
 * @returns {string}
 */
export function formatDate(value) {
  const date = safeDate(value);
  return date ? format(date, "MMM d, yyyy") : "—";
}

/**
 * Formats a date with time (e.g., "Dec 26, 2026 · 7:30 PM").
 * @param {string|Date|number|null|undefined} value
 * @returns {string}
 */
export function formatDateTime(value) {
  const date = safeDate(value);
  return date ? format(date, "MMM d, yyyy · h:mm a") : "—";
}

/**
 * Formats a date as compact day label for charts (e.g., "Dec 26").
 * @param {string|Date|number|null|undefined} value
 * @returns {string}
 */
export function formatShortDay(value) {
  const date = safeDate(value);
  return date ? format(date, "MMM d") : "—";
}

/**
 * Escapes a single CSV cell value safely.
 * @param {unknown} value
 * @returns {string}
 */
export function csvEscape(value) {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
