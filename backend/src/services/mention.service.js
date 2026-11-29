import { User } from "../models/index.js";
import { NOTIFICATION_TYPES } from "../constants/eventTypes.js";
import { ACCOUNT_STATUS } from "../constants/roles.js";
import { findVisibleBlog } from "./blogDetail.service.js";
import { notifyIfAllowed, shorten } from "./notification.service.js";

const MENTION = /(?:^|[^a-z0-9_])@([a-z0-9_]{3,20})/gi;
const MAX_MENTIONS = 5;

export const extractMentions = (text) =>
  [...new Set([...text.matchAll(MENTION)].map((m) => m[1].toLowerCase()))].slice(0, MAX_MENTIONS);

/**
 * Notifies people mentioned in a comment. Skips yourself and anyone in `skip` (people who already
 * get a notification for this comment), ignores unknown names, and never tells someone about a post
 * they aren't allowed to see.
 */
export const notifyMentions = async ({ text, comment, user, blog, skip = [] }) => {
  const names = extractMentions(text);
  if (!names.length) return 0;

  const skipIds = new Set([String(user._id), ...skip.filter(Boolean).map(String)]);
  const people = await User.find({
    username: { $in: names }, status: ACCOUNT_STATUS.ACTIVE, deletedAt: { $exists: false },
  }).select("_id").lean();

  let notified = 0;
  for (const person of people) {
    if (skipIds.has(String(person._id))) continue;
    try {
      await findVisibleBlog({ id: blog._id, viewerId: person._id, requireLive: true });
    } catch {
      continue; // they can't see this post, so they hear nothing about it
    }
    const sent = await notifyIfAllowed({
      recipient: person._id,
      sender: user._id,
      type: NOTIFICATION_TYPES.MENTION,
      message: `${user.firstName} ${user.lastName} mentioned you in a comment on "${shorten(blog.title)}"`,
      resource: { kind: "comment", id: comment._id },
      dedupe: true,
    });
    if (sent) notified++;
  }
  return notified;
};