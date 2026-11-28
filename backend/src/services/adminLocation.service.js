import { User, UserPreference, UserLocation, LoginHistory } from "../models/index.js";
import { NOTIFICATION_TYPES } from "../constants/eventTypes.js";
import { ApiError } from "../utils/ApiError.js";
import { getPagination, buildMeta } from "../utils/pagination.js";
import { requireReason, escapeRegex } from "./adminGuards.js";
import { recordAudit } from "./audit.service.js";
import { createNotification } from "./notification.service.js";
import { presentRecord } from "./location.service.js";

const live = { deletedAt: { $exists: false } };

// History is visible only if the user consented AND chose to share it with administrators.
const isShared = (prefs) => Boolean(prefs?.locationConsent?.granted && prefs?.privacy?.allowLocationSharing);

const getSummary = async () => {
  const [consentGranted, sharingEnabled, withReported, topCountries] = await Promise.all([
    UserPreference.countDocuments({ "locationConsent.granted": true }),
    UserPreference.countDocuments({ "locationConsent.granted": true, "privacy.allowLocationSharing": true }),
    User.countDocuments({ ...live, "contact.country": { $nin: [null, ""] } }),
    User.aggregate([
      { $match: { ...live, "contact.country": { $nin: [null, ""] } } },
      { $group: { _id: { $toLower: "$contact.country" }, country: { $first: "$contact.country" }, users: { $sum: 1 } } },
      { $sort: { users: -1 } },
      { $limit: 5 },
      { $project: { _id: 0, country: 1, users: 1 } },
    ]),
  ]);
  return { consentGranted, sharingEnabled, withReportedLocation: withReported, topCountries };
};

export const listLocations = async ({ admin, req, query }) => {
  const { page, limit, skip } = getPagination(query, 20, 100);
  const filter = { ...live };
  if (query.q) filter.username = new RegExp(`^${escapeRegex(query.q.toLowerCase())}`);
  if (query.country) filter["contact.country"] = new RegExp(`^${escapeRegex(query.country)}$`, "i");
  if (query.consent !== undefined) {
    const consenting = await UserPreference.find({ "locationConsent.granted": true }).distinct("user");
    filter._id = query.consent ? { $in: consenting } : { $nin: consenting };
  }

  const [users, total, summary] = await Promise.all([
    User.find(filter).sort({ username: 1 }).skip(skip).limit(limit)
      .select("username firstName lastName contact.country contact.city").lean(),
    User.countDocuments(filter),
    getSummary(),
  ]);

  const ids = users.map((u) => u._id);
  const [prefsRows, loginRows, locationRows] = ids.length
    ? await Promise.all([
        UserPreference.find({ user: { $in: ids } }).select("user locationConsent privacy.allowLocationSharing").lean(),
        // the most recent login with a known (IP-derived) place
        LoginHistory.aggregate([
          { $match: { user: { $in: ids }, success: true, "approxLocation.country": { $exists: true } } },
          { $sort: { createdAt: -1 } },
          { $group: { _id: "$user", country: { $first: "$approxLocation.country" }, city: { $first: "$approxLocation.city" }, at: { $first: "$createdAt" } } },
        ]),
        UserLocation.aggregate([
          { $match: { user: { $in: ids } } },
          { $sort: { createdAt: -1 } },
          { $group: { _id: "$user", lastAt: { $first: "$createdAt" }, count: { $sum: 1 } } },
        ]),
      ])
    : [[], [], []];

  const prefs = new Map(prefsRows.map((p) => [String(p.user), p]));
  const logins = new Map(loginRows.map((l) => [String(l._id), l]));
  const locations = new Map(locationRows.map((l) => [String(l._id), l]));

  const items = users.map((u) => {
    const p = prefs.get(String(u._id));
    const login = logins.get(String(u._id));
    const stored = locations.get(String(u._id));
    const shared = isShared(p);
    return {
      _id: u._id,
      username: u.username,
      name: `${u.firstName} ${u.lastName}`,
      reported: { country: u.contact?.country || null, city: u.contact?.city || null },
      loginLocation: login ? { country: login.country, city: login.city || null, at: login.at } : null,
      consent: { granted: Boolean(p?.locationConsent?.granted), updatedAt: p?.locationConsent?.updatedAt || null },
      sharingAllowed: Boolean(p?.privacy?.allowLocationSharing),
      // stored-location details only appear for people who opted in; coordinates never appear in this list
      lastLocationUpdate: shared ? stored?.lastAt || null : null,
      historyAvailable: shared && Boolean(stored?.count),
    };
  });

  // opening this overview is itself recorded
  await recordAudit({
    req, admin, action: "location.list", targetType: "location",
    newValue: { filters: query, returned: items.length },
  });
  return { items, meta: { ...buildMeta(total, page, limit), summary } };
};

export const getUserHistory = async ({ admin, req, userId, reason, query }) => {
  const cleanReason = requireReason(reason);

  const user = await User.findOne({ _id: userId, ...live }).select("username");
  if (!user) throw ApiError.notFound("User not found");

  const prefs = await UserPreference.findOne({ user: user._id }).select("locationConsent privacy.allowLocationSharing").lean();
  if (!isShared(prefs)) {
    // even refused attempts are recorded
    await recordAudit({
      req, admin, action: "location.history_denied", targetType: "user", targetId: user._id, targetUser: user._id,
      reason: cleanReason,
    });
    throw new ApiError(403, "This user has not chosen to share their location history", null, "LOCATION_NOT_SHARED");
  }

  const { page, limit, skip } = getPagination(query, 20, 100);
  const filter = { user: user._id };
  const [rows, total] = await Promise.all([
    UserLocation.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    UserLocation.countDocuments(filter),
  ]);

  await recordAudit({
    req, admin, action: "location.history_view", targetType: "user", targetId: user._id, targetUser: user._id,
    newValue: { returned: rows.length, page }, reason: cleanReason,
  });
  // the user is told, without the admin's name
  await createNotification({
    recipient: user._id,
    type: NOTIFICATION_TYPES.MODERATION,
    message: "A Blogify administrator viewed your shared location history. You can stop sharing in your privacy settings.",
  });

  // the admin copy leaves out the retention date, nothing else is added
  const items = rows.map(({ expiresAt, ...record }) => {
    const { expiresAt: _unused, ...shown } = presentRecord({ ...record, expiresAt });
    return shown;
  });
  return { items, meta: buildMeta(total, page, limit) };
};