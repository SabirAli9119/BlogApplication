import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";
import * as svc from "../services/notificationFeed.service.js";

export const list = asyncHandler(async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  const { items, meta } = await svc.listNotifications({ user: req.user, query: req.validated.query });
  sendSuccess(res, items, "Notifications fetched", 200, meta);
});

export const unreadCount = asyncHandler(async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  sendSuccess(res, { count: await svc.countUnread(req.user._id) }, "Unread count fetched");
});

export const markRead = asyncHandler(async (req, res) => {
  sendSuccess(res, await svc.markRead({ user: req.user, id: req.validated.params.id }), "Marked as read");
});

export const readAll = asyncHandler(async (req, res) => {
  sendSuccess(res, await svc.markAllRead({ user: req.user, type: req.body.type }), "All marked as read");
});

export const remove = asyncHandler(async (req, res) => {
  sendSuccess(res, await svc.deleteNotification({ user: req.user, id: req.validated.params.id }), "Notification deleted");
});

export const clear = asyncHandler(async (req, res) => {
  sendSuccess(res, await svc.clearNotifications({ user: req.user, scope: req.validated.query.scope }), "Notifications cleared");
});