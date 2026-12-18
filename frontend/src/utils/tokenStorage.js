const ACCESS_KEY = "access_token";
const REFRESH_KEY = "refresh_token";

function safeGet(storageName, key) {
  try {
    return window[storageName].getItem(key);
  } catch {
    return null;
  }
}

function safeSet(storageName, key, value) {
  try {
    window[storageName].setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(storageName, key) {
  try {
    window[storageName].removeItem(key);
  } catch {
    // Ignore storage access errors (blocked storage / sandboxed frames).
  }
}

/** Read a stored auth token from persistent or session storage. */
export function getToken(key) {
  return safeGet("localStorage", key) || safeGet("sessionStorage", key);
}

/** Persist JWT tokens in localStorage when remembered, otherwise sessionStorage. */
export function setTokens(access, refresh, remember = false) {
  clearTokens();
  const preferred = remember ? "localStorage" : "sessionStorage";
  const fallback = remember ? "sessionStorage" : "localStorage";
  if (
    !safeSet(preferred, ACCESS_KEY, access) ||
    !safeSet(preferred, REFRESH_KEY, refresh)
  ) {
    safeSet(fallback, ACCESS_KEY, access);
    safeSet(fallback, REFRESH_KEY, refresh);
  }
}

/** Update the access token in whichever storage currently holds the session. */
export function updateAccessToken(access) {
  const storageName = safeGet("localStorage", REFRESH_KEY)
    ? "localStorage"
    : "sessionStorage";
  safeSet(storageName, ACCESS_KEY, access);
}

/** Remove JWT tokens from both persistent and session storage. */
export function clearTokens() {
  safeRemove("localStorage", ACCESS_KEY);
  safeRemove("localStorage", REFRESH_KEY);
  safeRemove("sessionStorage", ACCESS_KEY);
  safeRemove("sessionStorage", REFRESH_KEY);
}
