import { idOf } from "./normalize";

export const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// setIn({}, ["email", "likes"], true) → { email: { likes: true } }, merged into target
export function setIn(target, path, value) {
  if (path.length === 0) return value;
  const [head, ...rest] = path;
  return { ...target, [head]: setIn(isPlainObject(target?.[head]) ? target[head] : {}, rest, value) };
}

const first = (raw, ...keys) => {
  for (const key of keys) {
    const value = raw?.[key];
    if (value !== undefined && value !== null) return value;
  }
  return undefined;
};

function placeOf(raw) {
  const place = first(raw, "location", "geo", "place") ?? raw;
  if (typeof place === "string") return place;
  return [place?.city, place?.region ?? place?.state, place?.country].filter(Boolean).join(", ");
}

function deviceOf(raw) {
  const device = raw?.device;
  if (isPlainObject(device)) return [device.browser, device.os].filter(Boolean).join(" on ") || device.name || "";
  const pair = [raw?.browser, raw?.os].filter(Boolean).join(" on ");
  if (pair) return pair;
  if (typeof device === "string") return device;
  return String(first(raw, "deviceName", "userAgent") ?? "").slice(0, 80);
}

export function normalizeSession(raw) {
  if (!isPlainObject(raw)) return null;
  return {
    id: idOf(raw),
    device: deviceOf(raw) || "Unknown device",
    place: placeOf(raw),
    ip: first(raw, "ip", "ipAddress", "ipMasked") ?? "",
    current: Boolean(first(raw, "current", "isCurrent", "isCurrentSession")),
    lastActiveAt: first(raw, "lastActiveAt", "lastUsedAt", "lastSeenAt", "updatedAt", "createdAt"),
  };
}

export function normalizeLogin(raw) {
  if (!isPlainObject(raw)) return null;
  const result = String(first(raw, "result", "status") ?? "");
  return {
    id: idOf(raw),
    success: typeof raw.success === "boolean" ? raw.success : /success/i.test(result),
    suspicious: Boolean(first(raw, "suspicious", "isSuspicious", "flagged")),
    device: deviceOf(raw) || "Unknown device",
    place: placeOf(raw),
    ip: first(raw, "ip", "ipAddress", "ipMasked") ?? "",
    reason: first(raw, "reason", "failureReason") ?? "",
    createdAt: first(raw, "createdAt", "at", "timestamp"),
  };
}

export function normalizeActivity(raw) {
  if (!isPlainObject(raw)) return null;
  const result = String(first(raw, "result", "status") ?? "");
  return {
    id: idOf(raw),
    event: String(first(raw, "event", "action", "type") ?? "activity"),
    success: typeof raw.success === "boolean" ? raw.success : !/fail|denied|error/i.test(result),
    createdAt: first(raw, "createdAt", "at", "timestamp"),
  };
}

export function normalizeLocation(raw) {
  if (!isPlainObject(raw)) return null;
  const latitude = first(raw, "latitude", "lat");
  const longitude = first(raw, "longitude", "lng", "lon");
  return {
    id: idOf(raw),
    place: placeOf(raw),
    source: first(raw, "source") ?? "",
    latitude: typeof latitude === "number" ? latitude : null,
    longitude: typeof longitude === "number" ? longitude : null,
    createdAt: first(raw, "createdAt", "updatedAt", "at"),
  };
}

// Looks for the "has location consent been given?" yes/no, wherever the answer keeps it
export function extractConsent(data) {
  const search = (node, depth) => {
    if (!isPlainObject(node) || depth > 2) return undefined;
    for (const key of ["granted", "consent", "hasConsent", "consented", "locationConsent", "enabled"]) {
      const value = node[key];
      if (typeof value === "boolean") return value;
      if (isPlainObject(value)) {
        const inner = search(value, depth + 1);
        if (inner !== undefined) return inner;
      }
    }
    for (const value of Object.values(node)) {
      const inner = search(value, depth + 1);
      if (inner !== undefined) return inner;
    }
    return undefined;
  };
  return search(data, 0);
}

export function extractLatest(data) {
  const raw = first(data, "latest", "current", "lastLocation", "location");
  return isPlainObject(raw) ? normalizeLocation(raw) : null;
}