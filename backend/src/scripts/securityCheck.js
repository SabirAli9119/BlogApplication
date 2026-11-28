import { connectDB, disconnectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { Role, ActivityLog, LoginHistory, Session, Notification, AdminAuditLog } from "../models/index.js";
import { makeKit, GHOST_ID } from "./testKit.js";

const kit = makeKit();
const { API, check, call, mkUser, login, loginRaw } = kit;

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const why = { reason: "Testing the monitoring tools" };
const today = new Date().toISOString().slice(0, 10);

const loginWithUA = async (user, ua) => {
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": ua },
    body: JSON.stringify({ identifier: user.username, password: "Str0ng!Pass1" }),
  });
  return res.headers.getSetCookie().find((c) => c.startsWith("accessToken="))?.split(";")[0];
};

const run = async () => {
  await connectDB();
  let csa = null;
  let adminRoleId = null;
  let originalKeys = null;

  try {
    const adminRole = await Role.findOne({ name: "admin" }).populate("permissions", "key").lean();
    const adminKeys = new Set((adminRole?.permissions || []).map((p) => p.key));
    if (adminKeys.has("logs:view") || adminKeys.has("audit:view")) {
      throw new Error("This test expects the default Admin permissions (no logs:view or audit:view).");
    }

    const SA = await mkUser("sa", { role: "super_admin" });
    const AD = await mkUser("ad", { role: "admin" });
    const U1 = await mkUser("u1");
    const U2 = await mkUser("u2");
    const [csa_, cad, c1, c2] = await Promise.all([SA, AD, U1, U2].map(login));
    csa = csa_;
    check([csa, cad, c1, c2].every(Boolean), "test users can log in");

    /* ===================== a user's own security page ===================== */
    // U1: one normal sign-in (above), one failed attempt, one sign-in from a new device
    check((await loginRaw(U1, "Wrong!Pass1")).status === 401, "a failed sign-in is recorded");
    const phone = await loginWithUA(U1, IPHONE);
    await LoginHistory.create({
      user: U1._id, identifier: U1.username, success: true, deviceType: "desktop", browser: "Chrome", os: "Windows",
      ip: "203.0.113.9", approxLocation: { country: "IN", city: "Mumbai" },
    });

    check((await call(null, "GET", "/security/overview")).status === 401, "the security page requires login");
    let r = await call(c1, "GET", "/security/overview");
    const o = r.data.data;
    check(r.status === 200 && o.activeSessions === 2 && o.last30Days.failedLogins === 1 && o.last30Days.suspiciousLogins === 1, "the overview counts sessions, failures and suspicious sign-ins");
    check(o.recentSuspicious.length === 1 && o.recentSuspicious[0].suspiciousReasons.includes("new_device"), "the suspicious sign-in is listed with its reason");
    check(o.tips.some((t) => t.code === "SUSPICIOUS_LOGINS") && o.tips.some((t) => t.code === "EMAIL_UNVERIFIED"), "the overview gives practical tips");
    check(o.passwordChangedAt === null && Boolean(o.lastLoginAt) && o.emailVerified === false, "password, last login and email status are included");

    r = await call(c1, "GET", "/security/activity");
    const total = await ActivityLog.countDocuments({ user: U1._id });
    check(r.status === 200 && r.data.meta.total === total && r.data.data.some((x) => x.event === "login_success" && x.label === "Signed in"), "a user sees all of their own activity, with readable labels");
    check(!JSON.stringify(r.data).includes("::1") && r.data.data.every((x) => !("ip" in x) && !("user" in x)), "their activity shows no IP addresses");
    check((await call(c1, "GET", "/security/activity?event=login_success")).data.data.every((x) => x.event === "login_success"), "activity can be filtered by event");
    r = await call(c1, "GET", "/security/activity?result=failure");
    check(r.data.meta.total >= 1 && r.data.data.every((x) => x.result === "failure"), "activity can be filtered by result");
    check((await call(c1, "GET", `/security/activity?from=${today}&to=${today}`)).data.meta.total === total, "activity can be filtered by date");
    check((await call(c1, "GET", "/security/activity?from=2000-01-01&to=2000-01-02")).data.meta.total === 0, "a date range without activity is empty");
    check((await call(c1, "GET", `/security/activity?from=${today}&to=2000-01-01`)).status === 422, "a start date after the end date is rejected");
    check((await call(c1, "GET", "/security/activity?event=hacked")).status === 422, "an unknown event is rejected");
    check((await call(c1, "GET", "/security/activity?limit=1")).data.meta.hasNext === true, "activity is paginated");
    check((await call(c2, "GET", "/security/activity")).data.meta.total === (await ActivityLog.countDocuments({ user: U2._id })), "users never see each other's activity");

    r = await call(c1, "GET", "/security/login-history");
    check(r.status === 200 && r.data.meta.total >= 4 && r.data.data.every((x) => x.browser && x.os), "the login history lists sign-ins with device details");
    check(!JSON.stringify(r.data).includes("203.0.113.9") && r.data.data.every((x) => !("ip" in x)), "it never shows IP addresses");
    check(r.data.data.some((x) => x.location?.country === "IN" && x.location.city === "Mumbai"), "it shows the user's own approximate place");
    check((await call(c1, "GET", "/security/login-history?success=false")).data.data.every((x) => x.success === false), "failed sign-ins can be filtered");
    r = await call(c1, "GET", "/security/login-history?suspicious=true");
    const suspicious = r.data.data[0];
    check(r.data.meta.total === 1 && suspicious.suspiciousReasons.includes("new_device"), "suspicious sign-ins can be filtered");
    check((await call(c2, "GET", "/security/login-history")).data.data.every((x) => x.success), "users never see each other's sign-ins");

    r = await call(c1, "GET", "/security/sessions");
    check(r.status === 200 && r.data.data.length === 2 && r.data.data.filter((s) => s.isCurrent).length === 1, "the sessions list works in the security namespace");

    // "that wasn't me"
    check((await call(c1, "POST", `/security/login-history/${GHOST_ID}/not-me`)).status === 404, "an unknown sign-in gives 404");
    const failedEntry = await LoginHistory.findOne({ user: U1._id, success: false });
    check((await call(c1, "POST", `/security/login-history/${failedEntry._id}/not-me`)).status === 404, "a failed attempt cannot be reported (nobody got in)");
    const otherEntry = await LoginHistory.findOne({ user: U2._id, success: true });
    check((await call(c1, "POST", `/security/login-history/${otherEntry._id}/not-me`)).status === 404, "another user's sign-in cannot be reported");
    check((await call(phone, "GET", "/auth/me")).status === 200, "the unfamiliar device is signed in before the report");
    r = await call(c1, "POST", `/security/login-history/${suspicious._id}/not-me`);
    check(r.status === 200 && r.data.data.signedOut === 1 && r.data.data.advice === "change_password", "reporting a sign-in signs out the other devices");
    check((await call(phone, "GET", "/auth/me")).status === 401 && (await call(c1, "GET", "/auth/me")).status === 200, "the other device is out and the current one stays in");
    const flagged = await LoginHistory.findById(suspicious._id);
    check(flagged.suspicious && flagged.suspiciousReasons.includes("reported_by_user"), "the sign-in is flagged as reported by the user");
    check((await ActivityLog.countDocuments({ user: U1._id, event: "suspicious_login_reported" })) === 1, "the report is logged");
    check((await Notification.countDocuments({ recipient: U1._id, type: "security_alert", message: /wasn't you/ })) >= 1, "the user gets a security alert");

    // revoke others
    const [c1b, c1c] = [await login(U1), await login(U1)];
    r = await call(c1, "POST", "/security/sessions/revoke-others");
    check(r.status === 200 && r.data.data.revoked === 2, "all other sessions can be ended at once");
    check((await call(c1b, "GET", "/auth/me")).status === 401 && (await call(c1c, "GET", "/auth/me")).status === 401 && (await call(c1, "GET", "/auth/me")).status === 200, "only the current session survives");
    const second = await login(U1);
    const secondId = (await call(second, "GET", "/security/sessions")).data.data.find((s) => s.isCurrent)._id;
    check((await call(c1, "DELETE", `/security/sessions/${secondId}`)).status === 200 && (await call(second, "GET", "/auth/me")).status === 401, "one session can be ended from the security namespace");

    /* ===================== admin monitoring ===================== */
    check((await call(null, "GET", "/admin/activity-logs")).status === 401, "admin logs require login");
    check((await call(c1, "GET", "/admin/activity-logs")).status === 403, "a regular user cannot read them");
    check((await call(cad, "GET", "/admin/activity-logs")).status === 403, "an admin without logs:view cannot read them");
    check((await call(cad, "GET", "/admin/audit-logs")).status === 403, "an admin without audit:view cannot read the audit log");

    // hand the Admin role the two permissions (put back at the end)
    r = await call(csa, "GET", "/admin/roles");
    const roleRow = r.data.data.find((x) => x.name === "admin");
    adminRoleId = roleRow._id;
    originalKeys = roleRow.permissions;
    r = await call(csa, "PUT", `/admin/roles/${adminRoleId}/permissions`, {
      permissions: [...originalKeys, "logs:view", "audit:view"], reason: "Testing log access",
    });
    check(r.status === 200, "a super admin can grant log access to admins");

    // activity logs
    r = await call(csa, "GET", `/admin/activity-logs?user=${U1.username}&limit=100`);
    check(r.status === 200 && r.data.data.length > 0 && r.data.data.every((x) => x.user.username === U1.username), "activity can be searched by user");
    check(r.data.data.every((x) => x.label && x.at) && r.data.data.some((x) => x.event === "suspicious_login_reported"), "entries have labels, times and the report event");
    check(r.data.data.every((x) => x.ip === "localhost"), "a super admin sees a masked IP, never the real one");
    check((await call(csa, "GET", `/admin/activity-logs?user=${U1._id}`)).data.meta.total === r.data.meta.total, "a user id works as well as a username");
    check((await call(csa, "GET", `/admin/activity-logs?user=${U1.username}&event=login_failed`)).data.data.every((x) => x.event === "login_failed"), "the event filter works");
    check((await call(csa, "GET", `/admin/activity-logs?user=${U1.username}&result=failure`)).data.data.every((x) => x.result === "failure"), "the result filter works");
    check((await call(csa, "GET", "/admin/activity-logs?user=nobody_here_xyz")).data.meta.total === 0, "an unknown user gives an empty list");
    check((await call(csa, "GET", "/admin/activity-logs?event=hacked")).status === 422, "an unknown event is rejected");
    check(Boolean(await AdminAuditLog.findOne({ admin: SA._id, action: "activity.view_user", targetUser: U1._id })), "looking up one person's activity is audited");
    r = await call(cad, "GET", `/admin/activity-logs?user=${U2.username}`);
    check(r.status === 200 && r.data.data.every((x) => !("ip" in x)), "an admin without users:view_location sees no IP at all");
    check(Boolean(await AdminAuditLog.findOne({ admin: AD._id, action: "activity.view_user", targetUser: U2._id })), "an admin's lookup is audited too");

    // admin login history
    r = await call(csa, "GET", `/admin/login-history?user=${U1.username}&limit=100`);
    const rowWithPlace = r.data.data.find((x) => x.location?.country === "IN");
    check(r.status === 200 && rowWithPlace && rowWithPlace.ip === "203.0.113.x" && rowWithPlace.location.city === "Mumbai", "a super admin sees a masked IP and the login place");
    check(!JSON.stringify(r.data).includes("203.0.113.9") && r.data.data.every((x) => !("identifier" in x)), "raw IPs and typed identifiers never appear");
    r = await call(cad, "GET", `/admin/login-history?user=${U1.username}&limit=100`);
    check(r.status === 200 && r.data.data.every((x) => !("ip" in x) && !("location" in x)), "an admin without location access sees neither");
    check((await call(csa, "GET", `/admin/login-history?user=${U1.username}&success=false`)).data.data.every((x) => x.success === false), "failed sign-ins can be filtered");
    check((await call(csa, "GET", `/admin/login-history?user=${U1.username}&suspicious=true`)).data.data.length >= 1, "suspicious sign-ins can be filtered");
    check(Boolean(await AdminAuditLog.findOne({ admin: SA._id, action: "login_history.view_user", targetUser: U1._id })), "looking up one person's sign-ins is audited");

    // the report
    r = await call(csa, "GET", "/admin/activity-logs/summary?range=7d");
    const s = r.data.data;
    check(r.status === 200 && s.range.days === 7 && s.series.length === 7 && s.series[6].date === today, "the summary returns a 7-day series");
    check(s.totals.failedLogins >= 1 && s.totals.suspiciousLogins >= 1 && s.totals.successfulLogins >= 4 && s.totals.events >= 1, "totals count what happened");
    check("lockouts" in s.totals && "failedLogins" in s.change && "events" in s.previousTotals, "lockouts, changes and the previous period are included");
    check(s.byEvent.length > 0 && s.byEvent.every((e, i, a) => e.label && (i === 0 || a[i - 1].count >= e.count)), "events are ranked by how often they happened");
    check(s.retention.activityDays === env.retention.activityDays && s.retention.loginHistoryDays === env.retention.loginHistoryDays, "the active retention settings are shown");
    check((await call(csa, "GET", "/admin/activity-logs/summary?range=bogus")).status === 422, "an unknown range is rejected");
    check((await call(cad, "GET", "/admin/activity-logs/summary?range=7d")).status === 200, "an admin with logs:view can read the summary");

    /* ===================== audit log viewer ===================== */
    await call(csa, "PATCH", `/admin/users/${U2._id}/verify`, { verified: true, ...why });
    await call(csa, "PATCH", `/admin/users/${U2._id}/verify`, { verified: false, ...why });
    await call(csa, "PUT", `/admin/users/${U2._id}/restrictions`, { restrictions: ["comment"], ...why });
    const long = await AdminAuditLog.create({
      admin: SA._id, action: "test.long", targetType: "test", targetUser: U2._id, reason: "Long value test",
      previousValue: { text: "x".repeat(1000), list: Array.from({ length: 30 }, (_, i) => i) },
    });

    r = await call(csa, "GET", `/admin/audit-logs?admin=${SA.username}&limit=100`);
    check(r.status === 200 && r.data.data.every((x) => x.admin.username === SA.username), "the audit log can be searched by admin");
    check(r.data.data.some((x) => x.action === "user.verify" && x.reason === why.reason && x.targetUser.username === U2.username), "entries show the action, reason and target");
    const verifyRow = r.data.data.find((x) => x.action === "user.verify");
    check(verifyRow.metadata.route.startsWith("PATCH /api/admin/users/") && verifyRow.metadata.ip === "localhost", "entries show the route and a masked IP");
    check(verifyRow.previousValue && verifyRow.newValue, "entries show before and after values");
    check((await call(csa, "GET", "/admin/audit-logs?action=user.&limit=100")).data.data.every((x) => x.action.startsWith("user.")), "an action prefix finds a whole family of actions");
    check((await call(csa, "GET", "/admin/audit-logs?action=user.verify&limit=100")).data.data.every((x) => x.action === "user.verify"), "an exact action works");
    check((await call(csa, "GET", `/admin/audit-logs?targetUser=${U2.username}&limit=100`)).data.data.every((x) => x.targetUser.username === U2.username), "entries can be searched by the person they concern");
    check((await call(csa, "GET", `/admin/audit-logs?targetType=test`)).data.data.some((x) => x.action === "test.long"), "the target type filter works");
    check((await call(csa, "GET", `/admin/audit-logs?from=${today}&to=${today}&limit=100`)).data.meta.total >= 4, "the date filter works");
    check((await call(csa, "GET", "/admin/audit-logs?from=2000-01-01&to=2000-01-02")).data.meta.total === 0, "a date range without entries is empty");
    check((await call(csa, "GET", "/admin/audit-logs?admin=nobody_here_xyz")).data.meta.total === 0, "an unknown admin gives an empty list");
    check((await call(csa, "GET", "/admin/audit-logs")).data.meta.actions.includes("user.verify"), "the filter drop-down list of actions is included");

    r = await call(csa, "GET", "/admin/audit-logs?targetType=test");
    const listed = r.data.data.find((x) => x.action === "test.long");
    check(listed.previousValue.text.length <= 301 && listed.previousValue.list.length === 20, "lists show shortened values");
    r = await call(csa, "GET", `/admin/audit-logs/${long._id}`);
    check(r.status === 200 && r.data.data.entry.previousValue.text.length === 1000 && r.data.data.entry.previousValue.list.length === 30, "the detail view shows the full values");
    check((await call(csa, "GET", `/admin/audit-logs/${GHOST_ID}`)).status === 404, "an unknown entry gives 404");
    check((await call(csa, "GET", "/admin/audit-logs/not-an-id")).status === 422, "an invalid id is rejected");
    r = await call(cad, "GET", "/admin/audit-logs?targetType=test");
    check(r.status === 200 && r.data.data.every((x) => !("ip" in x.metadata)), "an admin without location access sees no IP in audit entries");
    check((await call(csa, "DELETE", `/admin/audit-logs/${long._id}`, why)).status === 404, "there is no way to delete an audit entry");
    check((await call(csa, "PUT", `/admin/audit-logs/${long._id}`, { reason: "tamper" })).status === 404, "and no way to change one");
    check((await AdminAuditLog.findById(long._id)).reason === "Long value test", "the entry is unchanged");

    /* ===================== ending one session as an admin ===================== */
    const targetSession = await Session.findOne({ user: U2._id, revokedAt: null });
    check((await call(cad, "DELETE", `/admin/sessions/${targetSession._id}`, why)).status === 403, "an admin without users:revoke_sessions cannot end sessions");
    check((await call(csa, "DELETE", `/admin/sessions/${targetSession._id}`, {})).status === 422, "a reason is required");
    check((await call(csa, "DELETE", `/admin/sessions/${GHOST_ID}`, why)).status === 404, "an unknown session gives 404");
    const ownSession = await Session.findOne({ user: SA._id, revokedAt: null });
    check((await call(csa, "DELETE", `/admin/sessions/${ownSession._id}`, why)).status === 400, "an admin cannot end their own session this way");
    check((await call(c2, "GET", "/auth/me")).status === 200, "the user is signed in before");
    r = await call(csa, "DELETE", `/admin/sessions/${targetSession._id}`, why);
    check(r.status === 200 && (await call(c2, "GET", "/auth/me")).status === 401, "a super admin can end a user's session");
    const revokeLog = await AdminAuditLog.findOne({ action: "session.revoke", targetUser: U2._id });
    check(revokeLog && revokeLog.reason === why.reason && String(revokeLog.targetId) === String(targetSession._id), "ending a session is audited");
    check((await Notification.countDocuments({ recipient: U2._id, type: "security_alert", message: /ended one of your sessions/ })) >= 1, "the user is told");
    check((await call(c2, "GET", "/auth/me")).status === 401 && (await ActivityLog.countDocuments({ user: U2._id, event: "session_terminated" })) >= 1, "the event appears in the user's activity");

    kit.done();
  } finally {
    // put the Admin role back exactly as it was (through the API, so the server's cache refreshes too)
    if (csa && adminRoleId && originalKeys) {
      await call(csa, "PUT", `/admin/roles/${adminRoleId}/permissions`, {
        permissions: originalKeys, reason: "Restoring the original permissions after the test",
      }).catch(() => {});
    }
    await kit.cleanupUsers();
    await disconnectDB();
  }
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});