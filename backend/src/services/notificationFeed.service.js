import { Notification, User, Blog, Comment } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { getPagination, buildMeta } from "../utils/pagination.js";
import { emitToUser } from "../config/socket.js";

export const countUnread = (userId) => Notification.countDocuments({ recipient: userId, isRead: false });

/**
 * Turns notification documents into what the UI needs: the sender's public card and a "target"
 * with just enough to build a link (post slug, username). A deleted target becomes null.
 */
export const presentNotifications = async (docs) => {
  const items = docs.map((d) => (typeof d.toObject === "function" ? d.toObject() : d));
  const idsOf = (kind) => [
    ...new Set(items.filter((n) => n.resource?.kind === kind && n.resource.id).map((n) => String(n.resource.id))),
  ];
  const senderIds = [...new Set(items.filter((n) => n.sender).map((n) => String(n.sender._id ?? n.sender)))];
  const [blogIds, commentIds, userIds] = [idsOf("blog"), idsOf("comment"), idsOf("user")];

  const [senders, blogs, comments, people] = await Promise.all([
    senderIds.length ? User.find({ _id: { $in: senderIds } }).select("username firstName lastName avatar.url").lean() : [],
    blogIds.length ? Blog.find({ _id: { $in: blogIds } }).select("slug title deletedAt").lean() : [],
    commentIds.length ? Comment.find({ _id: { $in: commentIds } }).select("blog").lean() : [],
    userIds.length ? User.find({ _id: { $in: userIds }, deletedAt: { $exists: false } }).select("username").lean() : [],
  ]);
  const commentBlogIds = comments.map((c) => String(c.blog));
  const commentBlogs = commentBlogIds.length
    ? await Blog.find({ _id: { $in: commentBlogIds } }).select("slug title deletedAt").lean()
    : [];

  const toMap = (list) => new Map(list.map((x) => [String(x._id), x]));
  const [senderMap, blogMap, commentMap, personMap, commentBlogMap] = [
    toMap(senders), toMap(blogs), toMap(comments), toMap(people), toMap(commentBlogs),
  ];

  const targetOf = (n) => {
    const r = n.resource;
    if (!r?.kind || !r.id) return null;
    const key = String(r.id);
    if (r.kind === "blog") {
      const b = blogMap.get(key);
      return b && !b.deletedAt ? { kind: "blog", id: r.id, slug: b.slug, title: b.title } : null;
    }
    if (r.kind === "comment") {
      const c = commentMap.get(key);
      const b = c && commentBlogMap.get(String(c.blog));
      return b && !b.deletedAt ? { kind: "comment", id: r.id, blogSlug: b.slug, blogTitle: b.title } : null;
    }
    if (r.kind === "user") {
      const u = personMap.get(key);
      return u ? { kind: "user", id: r.id, username: u.username } : null;
    }
    return { kind: r.kind, id: r.id };
  };

  return items.map((n) => {
    const s = n.sender ? senderMap.get(String(n.sender._id ?? n.sender)) : null;
    return {
      _id: n._id,
      type: n.type,
      message: n.message,
      isRead: n.isRead,
      readAt: n.readAt || null,
      createdAt: n.createdAt,
      sender: s
        ? {
            _id: s._id,
            username: s.username,
            firstName: s.firstName,
            lastName: s.lastName,
            avatar: s.avatar?.url ? { url: s.avatar.url } : undefined,
          }
        : null,
      target: targetOf(n),
    };
  });
};

// Tells every open tab and device of this user what changed, so they all stay in sync.
const sync = async (userId, payload) => {
  const unread = await countUnread(userId);
  emitToUser(userId, "unread-count", { count: unread });
  emitToUser(userId, "notifications:changed", payload);
  return unread;
};

export const listNotifications = async ({ user, query }) => {
  const { page, limit, skip } = getPagination(query, 20, 50);
  const filter = { recipient: user._id };
  if (query.unread !== undefined) filter.isRead = !query.unread;
  if (query.type) filter.type = query.type;

  const [rows, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
    countUnread(user._id),
  ]);
  return { items: await presentNotifications(rows), meta: { ...buildMeta(total, page, limit), unread } };
};

// Only your own notifications can be found here, anything else is a 404.
export const markRead = async ({ user, id }) => {
  const notification = await Notification.findOne({ _id: id, recipient: user._id });
  if (!notification) throw ApiError.notFound("Notification not found");

  if (!notification.isRead) {
    await Notification.updateOne({ _id: id }, { $set: { isRead: true, readAt: new Date() } });
  }
  return { unread: await sync(user._id, { action: "read", ids: [String(id)] }) };
};

export const markAllRead = async ({ user, type }) => {
  const result = await Notification.updateMany(
    { recipient: user._id, isRead: false, ...(type && { type }) },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return { updated: result.modifiedCount, unread: await sync(user._id, { action: "read-all", type: type || null }) };
};

export const deleteNotification = async ({ user, id }) => {
  const result = await Notification.deleteOne({ _id: id, recipient: user._id });
  if (!result.deletedCount) throw ApiError.notFound("Notification not found");
  return { unread: await sync(user._id, { action: "deleted", ids: [String(id)] }) };
};

export const clearNotifications = async ({ user, scope = "read" }) => {
  const result = await Notification.deleteMany({ recipient: user._id, ...(scope === "read" && { isRead: true }) });
  return { deleted: result.deletedCount, unread: await sync(user._id, { action: "cleared", scope }) };
};