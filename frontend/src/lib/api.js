import { storage } from "./storage";

const BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");

export const SESSION_EXPIRED_EVENT = "blogify:session-expired";

const LAST_REFRESH_KEY = "blogify:last-refresh";
const REFRESH_LOCK = "blogify-refresh";

// For these calls a 401 means "wrong details", not "your access token expired",
// so we must not try to refresh.
const NO_REFRESH_PATHS = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/verify-email",
  "/auth/resend-verification",
]);

export class ApiError extends Error {
  constructor(message, { status = 0, code = "UNKNOWN", details = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status; // HTTP status, or 0 when the server could not be reached
    this.code = code; // machine-readable code from the API, e.g. VALIDATION_ERROR
    this.details = details; // per-field problems for 422 responses
  }
}

function buildUrl(path, params) {
  const url = `${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  if (!params) return url;

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    // The API rejects repeated parameters (?a=1&a=2), so lists are sent as "1,2"
    search.append(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  const query = search.toString();
  return query ? `${url}?${query}` : url;
}

async function parseBody(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ---- token refresh -------------------------------------------------------
// Refresh tokens are single-use. If two requests (or two browser tabs) refreshed at
// the same moment, the second would present an already-used token, which the server
// treats as theft and ends the session. So:
//   1. inside this tab, all requests share ONE refresh call
//   2. across tabs, a lock makes the refreshes take turns
//   3. a tab that waited skips its refresh if another tab just did it

let inFlightRefresh = null;

async function performRefresh() {
  const last = Number(storage.get(LAST_REFRESH_KEY) || 0);
  if (Date.now() - last < 10_000) return true;

  try {
    const response = await fetch(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return false;
    storage.set(LAST_REFRESH_KEY, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

function refreshSession() {
  if (!inFlightRefresh) {
    const run = () =>
      typeof navigator !== "undefined" && navigator.locks
        ? navigator.locks.request(REFRESH_LOCK, performRefresh)
        : performRefresh();
    inFlightRefresh = run().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

// ---- the request function ------------------------------------------------

async function request(method, path, options = {}, isRetry = false) {
  const { params, body, signal, headers } = options;
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;

  let response;
  try {
    response = await fetch(buildUrl(path, params), {
      method,
      credentials: "include", // send the HTTP-only login cookies
      signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error; // cancelled on purpose
    throw new ApiError("Cannot reach the server. Check your connection and try again.", {
      status: 0,
      code: "NETWORK_ERROR",
    });
  }

  if (response.status === 401 && !NO_REFRESH_PATHS.has(path)) {
    if (!isRetry && (await refreshSession())) {
      return request(method, path, options, true); // try once more with the new cookies
    }
    // Refresh failed, or the retry was refused too: the session is really over.
    // (/auth/me is how the app asks "am I logged in?", so a 401 there is normal.)
    if (path !== "/auth/me") window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }

  const payload = await parseBody(response);

  if (!response.ok) {
    throw new ApiError(payload?.message || "Something went wrong. Please try again.", {
      status: response.status,
      code: payload?.code,
      details: payload?.details,
    });
  }

  return payload; // the whole envelope: { success, message, data, meta }
}

export const api = {
  get: (path, options) => request("GET", path, options),
  post: (path, body, options) => request("POST", path, { ...options, body }),
  put: (path, body, options) => request("PUT", path, { ...options, body }),
  patch: (path, body, options) => request("PATCH", path, { ...options, body }),
  // admin deletes need a reason: api.delete(path, { body: { reason } })
  delete: (path, options) => request("DELETE", path, options),
};