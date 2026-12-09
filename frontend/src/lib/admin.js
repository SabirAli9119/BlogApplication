import { humanize } from "./dashboard";
import { mapFieldErrors } from "./forms";
import { idOf, normalizeAuthor, normalizeBlog, normalizeCategory } from "./normalize";
import { normalizeLogin } from "./settings";
import { getRole } from "./user";

// shared table cell looks
export const TH = "px-4 py-2.5 font-medium text-zinc-600";
export const TD = "px-4 py-3 align-top";

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

const first = (raw, ...keys) => {
  for (const key of keys) {
    const value = raw?.[key];
    if (value !== undefined && value !== null) return value;
  }
  return undefined;
};

// "Validation failed: field: message; field: message"
export function errorText(error) {
  const details = Object.entries(mapFieldErrors(error?.details)).map(([field, message]) =>
    field === "_form" ? message : `${field}: ${message}`
  );
  return details.length > 0 ? `${error.message}: ${details.join("; ")}` : error?.message || "Something went wrong.";
}

export function statusTone(status) {
  const value = String(status ?? "").toLowerCase();
  if (/^(active|published|resolved|approved|success)$/.test(value)) return "green";
  if (/^(suspended|scheduled|pending|open|draft|unpublished)$/.test(value)) return "amber";
  if (/^(banned|removed|rejected|failed|failure)$/.test(value)) return "red";
  return "neutral";
}

export const valueText = (value) =>
  value === null || value === undefined ? "—" : typeof value === "object" ? JSON.stringify(value) : String(value);

// ---- permissions ----
export const permissionKey = (entry) =>
  typeof entry === "string" ? entry : (entry?.key ?? entry?.name ?? entry?.slug ?? entry?.permission ?? null);

export const toKeys = (list) => (Array.isArray(list) ? list.map(permissionKey).filter(Boolean) : []);

export const extractPermissionKeys = (data) => (Array.isArray(data) ? toKeys(data) : toKeys(data?.permissions ?? data?.keys));

// The catalogue may be a list, or a list per group; either becomes [{ key, label, group }]
export function normalizePermissionCatalogue(data) {
  let entries = [];
  if (Array.isArray(data)) entries = data;
  else if (Array.isArray(data?.permissions)) entries = data.permissions;
  else if (isObject(data)) {
    entries = Object.entries(data).flatMap(([group, value]) =>
      Array.isArray(value)
        ? value.map((entry) => (typeof entry === "string" ? { key: entry, group } : { ...entry, group: entry.group ?? group }))
        : []
    );
  }
  return entries
    .map((entry) => {
      const key = permissionKey(entry);
      if (!key) return null;
      const object = isObject(entry) ? entry : {};
      return { key, label: object.label ?? object.description ?? null, group: object.group ?? key.split(":")[0] };
    })
    .filter(Boolean);
}

export function groupPermissions(catalogue) {
  const groups = new Map();
  for (const entry of catalogue) groups.set(entry.group, [...(groups.get(entry.group) ?? []), entry]);
  return groups;
}

export function normalizeRole(raw) {
  if (!isObject(raw)) return null;
  const name = String(first(raw, "name", "key", "slug") ?? "");
  return {
    id: idOf(raw),
    name,
    label: first(raw, "label", "displayName") ?? humanize(name),
    permissions: toKeys(raw.permissions),
    locked: Boolean(first(raw, "locked", "isSystem")) || name === "super_admin",
  };
}

// ---- users ----
export function normalizeAdminUser(raw) {
  if (!isObject(raw)) return null;
  return {
    id: idOf(raw),
    username: raw.username,
    firstName: raw.firstName,
    lastName: raw.lastName,
    email: raw.email ?? "",
    avatar: raw.avatar,
    role: getRole(raw),
    status: String(raw.status ?? "active"),
    verified: Boolean(first(raw, "isVerified", "emailVerified", "verified")),
    deleted: Boolean(first(raw, "deletedAt", "isDeleted")),
    suspendedUntil: first(raw, "suspendedUntil", "suspensionEndsAt") ?? raw.suspension?.until,
    restrictions: isObject(raw.restrictions) ? raw.restrictions : null,
    createdAt: raw.createdAt,
    lastLoginAt: first(raw, "lastLoginAt", "lastLogin"),
    raw,
  };
}

// ---- posts and categories ----
export function normalizeAdminPost(raw) {
  const blog = normalizeBlog(raw);
  if (!blog) return null;
  return {
    ...blog,
    status: String(raw.status ?? ""),
    deleted: Boolean(first(raw, "deletedAt", "isDeleted")),
    locked: Boolean(raw.moderationLocked),
  };
}

export function normalizeAdminCategory(raw) {
  const category = normalizeCategory(raw);
  if (!category || typeof raw !== "object") return null;
  return { ...category, isActive: first(raw, "isActive", "active") ?? true };
}

// ---- reports ----
export function normalizeReport(raw) {
  if (!isObject(raw)) return null;
  const target = isObject(raw.target) ? raw.target : isObject(raw.targetId) ? raw.targetId : null;
  const appeal = isObject(raw.appeal) ? raw.appeal : null;
  return {
    id: idOf(raw),
    status: String(raw.status ?? "open"),
    targetType: String(first(raw, "targetType", "type") ?? ""),
    targetId: isObject(raw.targetId) ? idOf(raw.targetId) : (raw.targetId ?? idOf(target)),
    target,
    reason: String(raw.reason ?? ""),
    details: raw.details ?? "",
    reporter: normalizeAuthor(first(raw, "reporter", "reportedBy", "createdBy", "user")),
    createdAt: raw.createdAt,
    note: first(raw, "note", "resolutionNote") ?? "",
    appeal: appeal
      ? {
          message: first(appeal, "message", "text") ?? "",
          status: String(first(appeal, "status", "decision") ?? "pending"),
          response: appeal.response ?? "",
          createdAt: appeal.createdAt,
        }
      : null,
  };
}

// what a report is about, and where to look at it
export function reportTarget(report) {
  const { target, targetType, targetId } = report;
  if (/blog|post|story/i.test(targetType)) {
    return { label: target?.title ?? `Story ${targetId ?? ""}`.trim(), to: target?.slug ? `/blog/${target.slug}` : null };
  }
  if (/user|account/i.test(targetType)) {
    const id = idOf(target) ?? targetId;
    return { label: target?.username ? `@${target.username}` : `User ${targetId ?? ""}`.trim(), to: id ? `/admin/users/${id}` : null };
  }
  if (/comment/i.test(targetType)) {
    return { label: target?.content ? `“${String(target.content).slice(0, 80)}”` : `Comment ${targetId ?? ""}`.trim(), to: null };
  }
  return { label: `${targetType} ${targetId ?? ""}`.trim(), to: null };
}

export const appealPending = (report) =>
  Boolean(report.appeal) && !/approved|rejected|denied|upheld|granted|decided|closed/i.test(report.appeal.status);

// ---- logs ----
export function normalizeActivityLog(raw) {
  if (!isObject(raw)) return null;
  const result = String(first(raw, "result", "status") ?? "");
  return {
    id: idOf(raw),
    user: normalizeAuthor(first(raw, "user", "actor")),
    event: String(first(raw, "event", "action", "type") ?? "activity"),
    success: typeof raw.success === "boolean" ? raw.success : !/fail|denied|error/i.test(result),
    ip: first(raw, "ip", "ipAddress", "ipMasked") ?? "",
    createdAt: first(raw, "createdAt", "at", "timestamp"),
  };
}

export function normalizeAdminLogin(raw) {
  const login = normalizeLogin(raw);
  return login ? { ...login, user: normalizeAuthor(first(raw, "user", "actor")) } : null;
}

function normalizeChanges(changes) {
  let list = [];
  if (Array.isArray(changes)) list = changes;
  else if (isObject(changes)) {
    list = Object.entries(changes).map(([field, value]) => ({ field, ...(isObject(value) ? value : { after: value }) }));
  }
  return list.map((entry) => ({
    field: String(first(entry, "field", "path", "key") ?? "field"),
    before: first(entry, "before", "from", "old", "previous") ?? null,
    after: first(entry, "after", "to", "new", "next") ?? null,
  }));
}

function targetLabel(raw) {
  const user = raw.targetUser;
  if (isObject(user) && user.username) return `@${user.username}`;
  const target = raw.target;
  if (isObject(target)) return target.title ?? (target.username ? `@${target.username}` : null) ?? target.name ?? target.slug ?? idOf(target) ?? "";
  return `${raw.targetType ?? ""} ${raw.targetId ?? ""}`.trim();
}

export function normalizeAudit(raw) {
  if (!isObject(raw)) return null;
  return {
    id: idOf(raw),
    createdAt: raw.createdAt,
    admin: normalizeAuthor(first(raw, "admin", "actor", "performedBy")),
    action: String(first(raw, "action", "event") ?? "action"),
    targetType: String(raw.targetType ?? ""),
    target: targetLabel(raw),
    reason: raw.reason ?? "",
    changes: normalizeChanges(raw.changes),
    ip: first(raw, "ip", "ipAddress", "ipMasked") ?? "",
  };
}

export function normalizeAdminLocation(raw) {
  if (!isObject(raw)) return null;
  const person = isObject(raw.user) ? raw.user : raw;
  const place = first(raw, "location", "latest", "lastLocation") ?? raw;
  return {
    id: idOf(person),
    user: normalizeAuthor(person),
    place: typeof place === "string" ? place : [place?.city, place?.state ?? place?.region, place?.country].filter(Boolean).join(", "),
    updatedAt: first(raw, "updatedAt", "createdAt", "at") ?? place?.createdAt,
  };
}