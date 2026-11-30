/**
 * Formatting utilities for currency, dates, numbers, and strings
 */

/**
 * Format a numeric amount to a standard currency string (e.g. $89.50)
 * @param {number|string} amount
 * @param {string} currencySymbol - Default '$'
 * @returns {string}
 */
export function formatCurrency(amount, currencySymbol = "$") {
  const numeric = typeof amount === "number" ? amount : parseFloat(amount);
  if (isNaN(numeric)) {
    return `${currencySymbol}0.00`;
  }
  return `${currencySymbol}${numeric.toFixed(2)}`;
}

/**
 * Format an ISO date string to a localized human-readable date
 * @param {string|Date} dateValue
 * @returns {string}
 */
export function formatDate(dateValue) {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}

/**
 * Format an order ID to an invoice-style display number
 * @param {number|string} id
 * @returns {string}
 */
export function formatOrderNumber(id) {
  if (!id) return "#00000";
  return `#ORD-${String(id).padStart(5, "0")}`;
}

/**
 * Truncate long strings with an ellipsis
 * @param {string} text
 * @param {number} maxLength
 * @returns {string}
 */
export function truncate(text, maxLength = 60) {
  if (!text) return "";
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "...";
}
