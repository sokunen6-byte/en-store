/**
 * General helper functions
 */

/**
 * Conditionally joins classNames together into a clean string
 * @param  {...any} classes
 * @returns {string}
 */
export function clsx(...classes) {
  return classes.filter(Boolean).join(" ");
}

/**
 * Safely parses JSON from localStorage with a fallback
 * @param {string} key
 * @param {any} fallback
 * @returns {any}
 */
export function getStorageItem(key, fallback = null) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Safely stores JSON in localStorage
 * @param {string} key
 * @param {any} value
 */
export function setStorageItem(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`Failed to store item ${key} in localStorage:`, err);
  }
}
