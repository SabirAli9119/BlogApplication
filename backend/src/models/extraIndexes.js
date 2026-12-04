import { User, Blog, Notification, ActivityLog, LoginHistory, AdminAuditLog, Session } from "./index.js";

// [model, keys, why]
export const extraIndexes = [
  [User, { createdAt: -1 }, "admin user list and registration charts"],
  [User, { lastLoginAt: -1 }, "admin list sorted by last login"],
  [Blog, { createdAt: -1 }, "admin post list"],
  [Blog, { author: 1, updatedAt: -1 }, "my posts, newest edit first"],
  [Blog, { author: 1, status: 1, publishedAt: -1 }, "author pages"],
  [Blog, { tags: 1, status: 1, publishedAt: -1 }, "tag pages"],
  [Blog, { status: 1, views: -1, publishedAt: -1 }, "most popular"],
  [Notification, { recipient: 1, createdAt: -1 }, "the notification list"],
  [ActivityLog, { createdAt: -1 }, "admin activity by date"],
  [LoginHistory, { createdAt: -1 }, "admin sign-ins by date"],
  [LoginHistory, { success: 1, createdAt: -1 }, "failed sign-ins"],
  [AdminAuditLog, { createdAt: -1 }, "the audit log, newest first"],
  [Session, { lastActiveAt: -1 }, "active users"],
];

// Safe to run any number of times: an index that already exists is left alone.
export const ensureExtraIndexes = async () => {
  for (const [Model, keys] of extraIndexes) await Model.collection.createIndex(keys);
  return extraIndexes.length;
};