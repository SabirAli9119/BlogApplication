import { UserLocation, UserPreference } from "../models/index.js";
import { EVENTS } from "../constants/eventTypes.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { getPagination, buildMeta } from "../utils/pagination.js";
import { toPlainText } from "../utils/sanitizeHtml.js";
import { logActivity } from "./activity.service.js";

export const MAX_RECORDS = 200; // per user: keep as little as possible
const DEDUPE_MS = 10 * 60 * 1000; // the same spot within 10 minutes is not saved again

// 2 decimals is about 1 km. Approximate ON PURPOSE: precise positions are never stored.
const roundCoord = (n) => Math.round(n * 100) / 100;

export const presentRecord = (r) => ({
  _id: r._id,
  source: r.source,
  country: r.country,
  state: r.state,
  city: r.city,
  coordinates:
    r.location?.coordinates?.length === 2
      ? { latitude: r.location.coordinates[1], longitude: r.location.coordinates[0] }
      : undefined,
  recordedAt: r.createdAt,
  expiresAt: r.expiresAt,
});

const sameSpot = (a, b) => {
  if (a.source !== b.source) return false;
  const ac = a.location?.coordinates;
  const bc = b.location?.coordinates;
  if (ac?.length || bc?.length) return Boolean(ac && bc) && ac[0] === bc[0] && ac[1] === bc[1];
  return ["country", "state", "city"].every((f) => (a[f] || "") === (b[f] || ""));
};

/* ---------- consent and status ---------- */

export const getStatus = async ({ user }) => {
  const [prefs, latest, total] = await Promise.all([
    UserPreference.findOne({ user: user._id }).select("locationConsent privacy.allowLocationSharing").lean(),
    UserLocation.findOne({ user: user._id }).sort({ createdAt: -1 }).lean(),
    UserLocation.countDocuments({ user: user._id }),
  ]);
  return {
    consent: { granted: Boolean(prefs?.locationConsent?.granted), updatedAt: prefs?.locationConsent?.updatedAt || null },
    sharingWithAdmins: Boolean(prefs?.privacy?.allowLocationSharing),
    latest: latest ? presentRecord(latest) : null,
    total,
    retentionDays: env.retention.locationDays,
    maxRecords: MAX_RECORDS,
  };
};

export const setConsent = async ({ user, granted, deleteHistory, device }) => {
  const prefs = await UserPreference.findOne({ user: user._id }).select("locationConsent").lean();
  if (!prefs) throw ApiError.notFound("Preferences not found");

  const was = Boolean(prefs.locationConsent?.granted);
  let updatedAt = prefs.locationConsent?.updatedAt || null;
  if (was !== granted) {
    updatedAt = new Date();
    await UserPreference.updateOne(
      { user: user._id },
      { $set: { "locationConsent.granted": granted, "locationConsent.updatedAt": updatedAt } }
    );
    await logActivity({
      user: user._id,
      event: granted ? EVENTS.LOCATION_CONSENT_GRANTED : EVENTS.LOCATION_CONSENT_REVOKED,
      device,
      resourceType: "location",
    });
  }

  // revoking can wipe the stored history in the same step
  let deleted = 0;
  if (!granted && deleteHistory) deleted = (await UserLocation.deleteMany({ user: user._id })).deletedCount;
  if (deleted) await logActivity({ user: user._id, event: EVENTS.LOCATION_HISTORY_DELETED, device, resourceType: "location" });

  return { consent: { granted, updatedAt }, deleted };
};

/* ---------- saving and reading ---------- */

export const saveLocation = async ({ user, input }) => {
  const prefs = await UserPreference.findOne({ user: user._id }).select("locationConsent").lean();
  if (!prefs?.locationConsent?.granted) {
    throw new ApiError(403, "Allow location features first, then share your location", null, "LOCATION_CONSENT_REQUIRED");
  }

  const place = {};
  for (const field of ["country", "state", "city"]) {
    if (input[field] === undefined) continue;
    const clean = toPlainText(input[field]);
    if (clean) place[field] = clean;
  }
  if (input.source === "manual" && !place.country) {
    throw new ApiError(422, "Validation failed", [{ field: "country", message: "Choose a country" }]);
  }

  const doc = { user: user._id, source: input.source, ...place };
  if (input.source === "browser") {
    doc.location = { type: "Point", coordinates: [roundCoord(input.longitude), roundCoord(input.latitude)] };
  }

  const latest = await UserLocation.findOne({ user: user._id }).sort({ createdAt: -1 }).lean();
  if (latest && Date.now() - latest.createdAt.getTime() < DEDUPE_MS && sameSpot(latest, doc)) {
    return { saved: false, record: presentRecord(latest) };
  }

  const created = await UserLocation.create(doc);

  // keep only the newest MAX_RECORDS
  const surplus = await UserLocation.find({ user: user._id }).sort({ createdAt: -1 }).skip(MAX_RECORDS).select("_id").lean();
  if (surplus.length) await UserLocation.deleteMany({ _id: { $in: surplus.map((s) => s._id) } });

  return { saved: true, record: presentRecord(created.toObject()) };
};

export const listHistory = async ({ user, query }) => {
  const { page, limit, skip } = getPagination(query, 20, 100);
  const filter = { user: user._id };
  const [rows, total] = await Promise.all([
    UserLocation.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    UserLocation.countDocuments(filter),
  ]);
  return { items: rows.map(presentRecord), meta: buildMeta(total, page, limit) };
};

export const deleteHistory = async ({ user, device }) => {
  const result = await UserLocation.deleteMany({ user: user._id });
  if (result.deletedCount) {
    await logActivity({ user: user._id, event: EVENTS.LOCATION_HISTORY_DELETED, device, resourceType: "location" });
  }
  return { deleted: result.deletedCount };
};

export const deleteRecord = async ({ user, id }) => {
  const result = await UserLocation.deleteOne({ _id: id, user: user._id });
  if (!result.deletedCount) throw ApiError.notFound("Location record not found");
};