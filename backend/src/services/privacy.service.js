import { UserPreference, Category } from "../models/index.js";
import { EVENTS } from "../constants/eventTypes.js";
import { ApiError } from "../utils/ApiError.js";
import { logActivity } from "./activity.service.js";

const NOTIFICATION_KEYS = ["email", "push", "newFollower", "likes", "comments", "mentions", "announcements"];
const PRIVACY_KEYS = [
  "profileVisibility", "allowFollowers", "allowMessages", "allowDiscovery",
  "allowLocationSharing", "showActivity", "showCountryPublic", "showCityPublic",
];
const COOKIE_KEYS = ["analytics", "marketing"];

const pick = (source = {}, keys) => Object.fromEntries(keys.map((key) => [key, source[key]]));

const present = (p) => ({
  blogging: {
    favoriteCategories: (p.blogging?.favoriteCategories || []).map((c) => ({ _id: c._id, name: c.name, slug: c.slug })),
    topics: p.blogging?.topics || [],
    contentLanguage: p.blogging?.contentLanguage,
    reading: pick(p.blogging?.reading, ["fontSize", "theme"]),
  },
  notifications: pick(p.notifications, NOTIFICATION_KEYS),
  privacy: pick(p.privacy, PRIVACY_KEYS),
  cookies: pick(p.cookies, COOKIE_KEYS),
  // read-only here: location consent changes only through /location/consent
  locationConsent: { granted: Boolean(p.locationConsent?.granted), updatedAt: p.locationConsent?.updatedAt || null },
  consent: { termsAcceptedAt: p.consent?.termsAcceptedAt, privacyAcceptedAt: p.consent?.privacyAcceptedAt },
});

export const getPreferences = async ({ user }) => {
  const prefs = await UserPreference.findOne({ user: user._id })
    .select("blogging notifications privacy cookies locationConsent consent")
    .populate({ path: "blogging.favoriteCategories", match: { isActive: true }, select: "name slug" })
    .lean();
  if (!prefs) throw ApiError.notFound("Preferences not found");
  return present(prefs);
};

export const updatePreferences = async ({ user, input, device }) => {
  const set = {};
  const copy = (section, keys) => {
    for (const key of keys) {
      if (input[section]?.[key] !== undefined) set[`${section}.${key}`] = input[section][key];
    }
  };
  copy("notifications", NOTIFICATION_KEYS);
  copy("privacy", PRIVACY_KEYS);
  copy("cookies", COOKIE_KEYS);

  const blogging = input.blogging;
  if (blogging) {
    if (blogging.topics !== undefined) set["blogging.topics"] = [...new Set(blogging.topics)];
    if (blogging.contentLanguage !== undefined) set["blogging.contentLanguage"] = blogging.contentLanguage;
    if (blogging.reading?.fontSize !== undefined) set["blogging.reading.fontSize"] = blogging.reading.fontSize;
    if (blogging.reading?.theme !== undefined) set["blogging.reading.theme"] = blogging.reading.theme;
    if (blogging.favoriteCategories !== undefined) {
      const ids = [...new Set(blogging.favoriteCategories)];
      const found = ids.length ? await Category.countDocuments({ _id: { $in: ids }, isActive: true }) : 0;
      if (found !== ids.length) throw ApiError.badRequest("One or more selected categories do not exist");
      set["blogging.favoriteCategories"] = ids;
    }
  }

  if (Object.keys(set).length) {
    const result = await UserPreference.updateOne({ user: user._id }, { $set: set }, { runValidators: true });
    if (!result.matchedCount) throw ApiError.notFound("Preferences not found");
    await logActivity({ user: user._id, event: EVENTS.PRIVACY_UPDATE, device, resourceType: "preferences" });
  }
  return getPreferences({ user });
};