const ACCESS_KEY = "access_token";
const REFRESH_KEY = "refresh_token";

/** Read a stored auth token from persistent or session storage. */
export function getToken(key) {
  return localStorage.getItem(key) || sessionStorage.getItem(key);
}

/** Persist JWT tokens in localStorage when remembered, otherwise sessionStorage. */
export function setTokens(access, refresh, remember = false) {
  clearTokens();
  const store = remember ? localStorage : sessionStorage;
  store.setItem(ACCESS_KEY, access);
  store.setItem(REFRESH_KEY, refresh);
}

/** Update the access token in whichever storage currently holds the session. */
export function updateAccessToken(access) {
  const store = localStorage.getItem(REFRESH_KEY)
    ? localStorage
    : sessionStorage;
  store.setItem(ACCESS_KEY, access);
}

/** Remove JWT tokens from both persistent and session storage. */
export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  sessionStorage.removeItem(ACCESS_KEY);
  sessionStorage.removeItem(REFRESH_KEY);
}
