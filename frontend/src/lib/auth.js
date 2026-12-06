import { api, ApiError } from "./api";
import { storage } from "./storage";

export const ME_KEY = ["auth", "me"];
export const AUTH_EVENT_KEY = "blogify:auth-event";

// accepts either { user: {...} } or the user object itself
export const normalizeUser = (data) => data?.user ?? data ?? null;

// Asks the server "who am I?". A visitor who is not logged in is a normal answer
// (null), not an error. If the access token has expired, api.js refreshes it quietly.
export async function fetchMe() {
  try {
    const response = await api.get("/auth/me");
    return normalizeUser(response?.data);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
}

// Tells the app's other open tabs that someone logged in or out
export function broadcastAuthEvent(type) {
  storage.set(AUTH_EVENT_KEY, JSON.stringify({ type, at: Date.now() }));
}