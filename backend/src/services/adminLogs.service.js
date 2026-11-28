import { ActivityLog, LoginHistory, AdminAuditLog, Session, User } from "../models/index.js";
import { PERMISSIONS } from "../constants/permissions.js";
import { NOTIFICATION_TYPES, EVENTS } from "../constants/eventTypes.js";
import { labelOf } from "../constants/eventLabels.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { getPagination, buildMeta } from "../utils/pagination.js";
import { dateRange } from "../utils/dateFilter.js";
import { maskIp } from "../utils/maskIp.js";
import { assertCanManage } from "../utils/roleRank.js";
import { hasPermission } from "./permission.service.js";
import { requireReason, escapeRegex } from "./adminGuards.js";
import { recordAudit } from "./audit.service.js";
import { logActivity } from "./activity.service.js";
import { createNotification } from "./notification.service.js";
import { sendSecurityAlertEmail } from "./email.service.js";
import { revokeSession } from "./session.service.js";
import {
  resolveRange, previousRange, inRange, sumByDay, buildSeries, sumSeries, percentChanges, describeRange,
} from "./analytics.service.js";

// Anything location-like (a masked IP, a login place) needs users:view_location.
const canSeeLocation = (admin) => hasPermission(admin, PERMISSIONS.USERS_VIEW_LOCATION);

// a username or user id -> the user's id (deleted accounts count: their history still matters)
const findUserId = async (value) => {
  const term = value.toLowerCase();
  const user = await User.findOne(/^[a-f\d]{24}$/.test(term) ? { _id: term } : { username: term }).select("_id").lean();
  return user?._id || null;
};

const emptyPage = (page, limit) => ({ items: [], meta: buildMeta(0, page, limit) });

/* ---------- activity logs ---------- */

export const listActivity = async ({ admin, req, query }) => {
  const { page, limit, skip } = getPagination(query, 25, 100);
  const filter = {};
  if (query.user) {
    const id = await findUserId(query.user);
    if (!id) return emptyPage(page, limit);
    filter.user = id;
  }
  if (query.event) filter.event = query.event;
  if (query.result) filter.result = query.result;
  const range = dateRange(query);
  if (range) filter.createdAt = range;

  const [rows, total, seeLocation] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("user", "username").lean(),
    ActivityLog.countDocuments(filter),
    canSeeLocation(admin),
  ]);

  // looking at one specific person's activity is recorded
  if (filter.user) {
    await recordAudit({
      req, admin, action: "activity.view_user", targetType: "user", targetId: filter.user, targetUser: filter.user,
      newValue: { returned: rows.length, event: query.event, result: query.result },
    });
  }

  const items = rows.map((r) => ({
    _id: r._id,
    at: r.createdAt,
    user: r.user ? { _id: r.user._id, username: r.user.username } : null,
    event: r.event,
    label: labelOf(r.event),
    result: r.result,
    resource: r.resourceType ? { type: r.resourceType, id: r.resourceId } : undefined,
    device: r.device?.browser ? { browser: r.device.browser, os: r.device.os, deviceType: r.device.deviceType } : undefined,
    ...(seeLocation && { ip: maskIp(r.ip) }),
  }));
  return { items, meta: buildMeta(total, page, limit) };
};

export const listLoginHistory = async ({ admin, req, query }) => {
  const { page, limit, skip } = getPagination(query, 25, 100);
  const filter = {};
  if (query.user) {
    const id = await findUserId(query.user);
    if (!id) return emptyPage(page, limit);
    filter.user = id;
  }
  if (query.success !== undefined) filter.success = query.success;
  if (query.suspicious !== undefined) filter.suspicious = query.suspicious;
  const range = dateRange(query);
  if (range) filter.createdAt = range;

  const [rows, total, seeLocation] = await Promise.all([
    LoginHistory.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("user", "username").lean(),
    LoginHistory.countDocuments(filter),
    canSeeLocation(admin),
  ]);

  if (filter.user) {
    await recordAudit({
      req, admin, action: "login_history.view_user", targetType: "user", targetId: filter.user, targetUser: filter.user,
      newValue: { returned: rows.length },
    });
  }

  // the typed email or username of failed attempts is left out on purpose
  const items = rows.map((l) => ({
    _id: l._id,
    at: l.createdAt,
    user: l.user ? { _id: l.user._id, username: l.user.username } : null,
    success: l.success,
    failureReason: l.failureReason,
    deviceType: l.deviceType,
    browser: l.browser,
    os: l.os,
    suspicious: l.suspicious,
    suspiciousReasons: l.suspiciousReasons,
    ...(seeLocation && {
      ip: maskIp(l.ip),
      location: l.approxLocation?.country ? { country: l.approxLocation.country, city: l.approxLocation.city || null } : null,
    }),
  }));
  return { items, meta: buildMeta(total, page, limit) };
};

/* ---------- the report ---------- */

const NAMES = ["events", "successfulLogins", "failedLogins", "suspiciousLogins", "auditEntries"];

const loadMetrics = async (range) => {
  const [events, successfulLogins, failedLogins, suspiciousLogins, auditEntries] = await Promise.all([
    sumByDay(ActivityLog, inRange(range, "createdAt"), "createdAt"),
    sumByDay(LoginHistory, { success: true, ...inRange(range, "createdAt") }, "createdAt"),
    sumByDay(LoginHistory, { success: false, ...inRange(range, "createdAt") }, "createdAt"),
    sumByDay(LoginHistory, { success: true, suspicious: true, ...inRange(range, "createdAt") }, "createdAt"),
    sumByDay(AdminAuditLog, inRange(range, "createdAt"), "createdAt"),
  ]);
  return { events, successfulLogins, failedLogins, suspiciousLogins, auditEntries };
};

export const getSummary = async ({ query }) => {
  const range = resolveRange(query);
  const before = previousRange(range);

  const [current, previous, byEvent, lockouts] = await Promise.all([
    loadMetrics(range),
    loadMetrics(before),
    ActivityLog.aggregate([
      { $match: inRange(range, "createdAt") },
      { $group: { _id: "$event", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    LoginHistory.countDocuments({ failureReason: "locked", ...inRange(range, "createdAt") }),
  ]);

  const series = buildSeries(range, current);
  const totals = sumSeries(series, NAMES);
  const previousTotals = sumSeries(buildSeries(before, previous), NAMES);

  return {
    range: describeRange(range),
    totals: { ...totals, lockouts },
    previousTotals,
    change: percentChanges(totals, previousTotals),
    series,
    byEvent: byEvent.map((e) => ({ event: e._id, label: labelOf(e._id), count: e.count })),
    retention: env.retention, // how long each kind of record is kept (days)
  };
};

/* ---------- audit log (read only) ---------- */

// Lists show shortened values; the detail view shows everything.
const preview = (value, depth = 0) => {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return value.length > 300 ? `${value.slice(0, 300)}…` : value;
  if (value instanceof Date || value._bsontype === "ObjectId") return value;
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => preview(v, depth + 1));
  if (typeof value === "object") {
    if (depth >= 3) return "[…]";
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, preview(v, depth + 1)]));
  }
  return value;
};

const presentAudit = (a, { full, seeLocation }) => ({
  _id: a._id,
  at: a.createdAt,
  admin: a.admin ? { _id: a.admin._id, username: a.admin.username } : null,
  action: a.action,
  targetType: a.targetType,
  targetId: a.targetId,
  targetUser: a.targetUser ? { _id: a.targetUser._id, username: a.targetUser.username } : null,
  reason: a.reason,
  previousValue: full ? a.previousValue : preview(a.previousValue),
  newValue: full ? a.newValue : preview(a.newValue),
  metadata: {
    route: a.metadata?.route,
    userAgent: a.metadata?.userAgent,
    ...(seeLocation && { ip: maskIp(a.metadata?.ip) }),
  },
});

export const listAudit = async ({ admin, query }) => {
  const { page, limit, skip } = getPagination(query, 25, 100);
  const filter = {};
  if (query.admin) {
    const id = await findUserId(query.admin);
    if (!id) return { ...emptyPage(page, limit), actions: [] };
    filter.admin = id;
  }
  if (query.targetUser) {
    const id = await findUserId(query.targetUser);
    if (!id) return { ...emptyPage(page, limit), actions: [] };
    filter.targetUser = id;
  }
  // "user." matches every action that starts with it
  if (query.action) filter.action = query.action.endsWith(".") ? new RegExp(`^${escapeRegex(query.action)}`) : query.action;
  if (query.targetType) filter.targetType = query.targetType;
  const range = dateRange(query);
  if (range) filter.createdAt = range;

  const [rows, total, actions, seeLocation] = await Promise.all([
    AdminAuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .populate("admin", "username").populate("targetUser", "username").lean(),
    AdminAuditLog.countDocuments(filter),
    AdminAuditLog.distinct("action"), // for the filter drop-down
    canSeeLocation(admin),
  ]);
  return {
    items: rows.map((a) => presentAudit(a, { full: false, seeLocation })),
    meta: { ...buildMeta(total, page, limit), actions: actions.sort() },
  };
};

export const getAuditEntry = async ({ admin, id }) => {
  const entry = await AdminAuditLog.findById(id).populate("admin", "username").populate("targetUser", "username").lean();
  if (!entry) throw ApiError.notFound("Audit entry not found");
  return presentAudit(entry, { full: true, seeLocation: await canSeeLocation(admin) });
};

/* ---------- ending one session ---------- */

export const revokeSessionById = async ({ admin, req, sessionId, reason }) => {
  const cleanReason = requireReason(reason);
  const session = await Session.findOne({ _id: sessionId, revokedAt: null, expiresAt: { $gt: new Date() } });
  if (!session) throw ApiError.notFound("Active session not found");
  const target = await User.findById(session.user);
  if (!target) throw ApiError.notFound("Active session not found");
  assertCanManage(admin, target);

  await revokeSession(session._id, "admin");
  await recordAudit({
    req, admin, action: "session.revoke", targetType: "session", targetId: session._id, targetUser: target._id,
    newValue: { browser: session.browser, os: session.os }, reason: cleanReason,
  });
  await logActivity({ user: target._id, event: EVENTS.SESSION_TERMINATED, resourceType: "session", resourceId: session._id });

  const message = `An administrator ended one of your sessions (${session.browser || "a browser"} on ${session.os || "a device"}). If you don't recognise it, change your password.`;
  await createNotification({ recipient: target._id, type: NOTIFICATION_TYPES.SECURITY_ALERT, message });
  await sendSecurityAlertEmail(target, message);
};