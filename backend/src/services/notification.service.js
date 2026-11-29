import { Notification, UserPreference } from "../models/index.js";
import { NOTIFICATION_TYPES } from "../constants/eventTypes.js";
import { emitToUser, isUserOnline } from "../config/socket.js";
import { presentNotifications } from "./notificationFeed.service.js";

export const shorten = (text = "", max = 80) => (text.length > max ? `${text.slice(0, max)}…` : text);

// Which of the user's notification switches controls each type (security alerts are never optional).
const PREFERENCE_BY_TYPE = {
  [NOTIFICATION_TYPES.NEW_FOLLOWER]: "newFollower",
  [NOTIFICATION_TYPES.BLOG_LIKE]: "likes",
  [NOTIFICATION_TYPES.NEW_COMMENT]: "comments",
  [NOTIFICATION_TYPES.COMMENT_REPLY]: "comments",
  [NOTIFICATION_TYPES.MENTION]: "mentions",
  [NOTIFICATION_TYPES.ADMIN_ANNOUNCEMENT]: "announcements",
};

// Live delivery. Never throws: the notification is already saved, the push is a bonus.
const pushNotification = async (doc) => {
  try {
    if (!isUserOnline(doc.recipient)) return; // nobody connected, nothing to do
    if (doc.type !== NOTIFICATION_TYPES.SECURITY_ALERT) {
      const prefs = await UserPreference.findOne({ user: doc.recipient }).select("notifications.push").lean();
      if (prefs?.notifications?.push === false) return; // saved for the bell, but not pushed live
    }
    const [payload] = await presentNotifications([doc]);
    emitToUser(doc.recipient, "notification", payload);
  } catch (err) {
    console.error("Push failed:", err.message);
  }
};

export const createNotification = async ({ recipient, sender, type, message, resource }) => {
  try {
    const doc = await Notification.create({ recipient, sender, type, message: shorten(message, 300), resource });
    await pushNotification(doc);
    return doc;
  } catch (err) {
    console.error("Notification failed:", err.message);
    return null;
  }
};

// Many at once (announcements, permission changes). Returns how many were created.
export const createNotifications = async (items) => {
  if (!items.length) return 0;
  const docs = await Notification.insertMany(items.map((i) => ({ ...i, message: shorten(i.message, 300) })));
  await Promise.all(docs.map(pushNotification));
  return docs.length;
};

// Never notifies you about your own action, respects the recipient's settings, and can skip repeats.
export const notifyIfAllowed = async ({ recipient, sender, type, message, resource, dedupe = false }) => {
  try {
    if (!recipient || (sender && String(recipient) === String(sender))) return null;

    const prefKey = PREFERENCE_BY_TYPE[type];
    if (prefKey) {
      const prefs = await UserPreference.findOne({ user: recipient }).select("notifications").lean();
      if (prefs?.notifications?.[prefKey] === false) return null;
    }

    if (dedupe) {
      const already = await Notification.exists({
        recipient,
        sender,
        type,
        "resource.kind": resource?.kind,
        "resource.id": resource?.id,
      });
      if (already) return null;
    }
    return await createNotification({ recipient, sender, type, message, resource });
  } catch (err) {
    console.error("Notify failed:", err.message);
    return null;
  }
};