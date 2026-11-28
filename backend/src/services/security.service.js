import { ActivityLog, LoginHistory, Session, Notification } from "../models/index.js";
import { EVENTS, NOTIFICATION_TYPES } from "../constants/eventTypes.js";
import { labelOf } from "../constants/eventLabels.js";
import { ApiError } from "../utils/ApiError.js";
import { getPagination, buildMeta } from "../utils/pagination.js";
import { dateRange } from "../utils/dateFilter.js";
import { revokeAllSessions } from "./session.service.js";
import { logActivity } from "./activity.service.js";
import { createNotification } from "./notification.service.js";
import { sendSecurityAlertEmail } from "./email.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// What a person sees about their OWN sign-ins: device and approximate place, never an IP address.
const presentLogin = (l) => ({
  _id: l._id,
  success: l.success,
  failureReason: l.failureReason,
  deviceType: l.deviceType,
  browser: l.browser,
  os: l.os,
  location: l.approxLocation?.country ? { country: l.approxLocation.country, city: l.approxLocation.city || null } : null,
  suspicious: l.suspicious,
  suspiciousReasons: l.suspiciousReasons,
  at: l.createdAt,
});

export const getOverview = async ({ user }) => {
  const since30 = new Date(Date.now() - 30 * DAY_MS);
  const [activeSessions, failed, suspicious, recent, unreadAlerts] = await Promise.all([
    Session.countDocuments({ user: user._id, revokedAt: null, expiresAt: { $gt: new Date() } }),
    LoginHistory.countDocuments({ user: user._id, success: false, createdAt: { $gte: since30 } }),
    LoginHistory.countDocuments({ user: user._id, success: true, suspicious: true, createdAt: { $gte: since30 } }),
    LoginHistory.find({ user: user._id, success: true, suspicious: true }).sort({ createdAt: -1 }).limit(5).lean(),
    Notification.countDocuments({ recipient: user._id, type: NOTIFICATION_TYPES.SECURITY_ALERT, isRead: false }),
  ]);

  const tips = [];
  if (!user.isEmailVerified) tips.push({ code: "EMAIL_UNVERIFIED", message: "Verify your email address so you can recover your account." });
  if (suspicious > 0) tips.push({ code: "SUSPICIOUS_LOGINS", message: "Some recent sign-ins looked unusual. Review them below." });
  if (failed >= 5) tips.push({ code: "MANY_FAILED_LOGINS", message: "There were several failed attempts to sign in to your account." });
  if (activeSessions >= 5) tips.push({ code: "MANY_SESSIONS", message: "You are signed in on many devices. End the ones you don't use." });
  const passwordDate = user.passwordChangedAt || user.createdAt;
  if (Date.now() - passwordDate.getTime() > 180 * DAY_MS) {
    tips.push({ code: "OLD_PASSWORD", message: "Your password is more than 6 months old. Consider changing it." });
  }

  return {
    activeSessions,
    lastLoginAt: user.lastLoginAt || null,
    passwordChangedAt: user.passwordChangedAt || null,
    emailVerified: Boolean(user.isEmailVerified),
    last30Days: { failedLogins: failed, suspiciousLogins: suspicious },
    recentSuspicious: recent.map(presentLogin),
    unreadSecurityAlerts: unreadAlerts,
    tips,
  };
};

export const listActivity = async ({ user, query }) => {
  const { page, limit, skip } = getPagination(query, 20, 100);
  const filter = { user: user._id };
  if (query.event) filter.event = query.event;
  if (query.result) filter.result = query.result;
  const range = dateRange(query);
  if (range) filter.createdAt = range;

  const [rows, total] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ActivityLog.countDocuments(filter),
  ]);
  const items = rows.map((r) => ({
    _id: r._id,
    event: r.event,
    label: labelOf(r.event),
    result: r.result,
    resource: r.resourceType ? { type: r.resourceType, id: r.resourceId } : undefined,
    device: r.device?.browser ? { browser: r.device.browser, os: r.device.os, deviceType: r.device.deviceType } : undefined,
    at: r.createdAt,
  }));
  return { items, meta: buildMeta(total, page, limit) };
};

export const listLoginHistory = async ({ user, query }) => {
  const { page, limit, skip } = getPagination(query, 20, 100);
  const filter = { user: user._id };
  if (query.success !== undefined) filter.success = query.success;
  if (query.suspicious !== undefined) filter.suspicious = query.suspicious;
  const range = dateRange(query);
  if (range) filter.createdAt = range;

  const [rows, total] = await Promise.all([
    LoginHistory.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    LoginHistory.countDocuments(filter),
  ]);
  return { items: rows.map(presentLogin), meta: buildMeta(total, page, limit) };
};

// "That wasn't me": flag the sign-in, sign out every other device, and warn the user.
export const reportNotMe = async ({ user, session, loginId, device }) => {
  const entry = await LoginHistory.findOne({ _id: loginId, user: user._id, success: true });
  if (!entry) throw ApiError.notFound("Sign-in not found");

  await LoginHistory.updateOne(
    { _id: entry._id },
    { $set: { suspicious: true }, $addToSet: { suspiciousReasons: "reported_by_user" } }
  );
  const result = await revokeAllSessions(user._id, "user_terminated", session._id);
  await logActivity({ user: user._id, event: EVENTS.SUSPICIOUS_LOGIN_REPORTED, device, resourceType: "login", resourceId: entry._id });

  const message =
    "You reported a sign-in that wasn't you. We signed out your other devices. Change your password now to keep your account safe.";
  await createNotification({ recipient: user._id, type: NOTIFICATION_TYPES.SECURITY_ALERT, message });
  await sendSecurityAlertEmail(user, message);
  return { signedOut: result.modifiedCount, advice: "change_password" };
};

export const revokeOtherSessions = async ({ user, session, device }) => {
  const result = await revokeAllSessions(user._id, "user_terminated", session._id);
  if (result.modifiedCount) {
    await logActivity({ user: user._id, event: EVENTS.SESSION_TERMINATED, device, resourceType: "session" });
  }
  return { revoked: result.modifiedCount };
};