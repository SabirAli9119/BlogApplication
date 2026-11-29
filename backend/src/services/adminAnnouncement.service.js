import { User, UserPreference } from "../models/index.js";
import { ADMIN_ROLES, ACCOUNT_STATUS } from "../constants/roles.js";
import { NOTIFICATION_TYPES } from "../constants/eventTypes.js";
import { ApiError } from "../utils/ApiError.js";
import { toPlainText } from "../utils/sanitizeHtml.js";
import { recordAudit } from "./audit.service.js";
import { createNotifications } from "./notification.service.js";

const BATCH = 500;

export const sendAnnouncement = async ({ admin, req, message, audience, usernames = [] }) => {
  const clean = toPlainText(message);
  if (clean.length < 3) {
    throw new ApiError(422, "Validation failed", [{ field: "message", message: "Write at least 3 characters" }]);
  }

  // people who switched announcements off are never messaged
  const optedOut = new Set((await UserPreference.find({ "notifications.announcements": false }).distinct("user")).map(String));
  const active = { status: ACCOUNT_STATUS.ACTIVE, deletedAt: { $exists: false } };

  let filter;
  let notFound = [];
  let skipped = 0;
  if (audience === "users") {
    const found = await User.find({ ...active, username: { $in: usernames } }).select("username").lean();
    const names = new Set(found.map((u) => u.username));
    notFound = usernames.filter((n) => !names.has(n));
    const wanted = found.filter((u) => !optedOut.has(String(u._id)));
    skipped = found.length - wanted.length;
    filter = { _id: { $in: wanted.map((u) => u._id) } };
  } else {
    filter = { ...active, _id: { $nin: [...optedOut] }, ...(audience === "admins" && { role: { $in: ADMIN_ROLES } }) };
  }

  // sent in batches, so even a very large audience doesn't load everyone into memory
  let recipients = 0;
  let batch = [];
  for await (const person of User.find(filter).select("_id").lean().cursor()) {
    batch.push({ recipient: person._id, type: NOTIFICATION_TYPES.ADMIN_ANNOUNCEMENT, message: clean });
    if (batch.length >= BATCH) {
      recipients += await createNotifications(batch);
      batch = [];
    }
  }
  if (batch.length) recipients += await createNotifications(batch);

  await recordAudit({
    req, admin, action: "announcement.send", targetType: "announcement",
    newValue: { audience, usernames: audience === "users" ? usernames : undefined, message: clean, recipients },
  });

  return { recipients, ...(audience === "users" && { notFound, optedOut: skipped }) };
};