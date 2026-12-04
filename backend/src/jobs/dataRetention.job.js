import {
  Blog, Comment, Like, Bookmark, ReadingHistory, BlogView, BlogDailyView, Notification, User,
  UserPreference, Session, LoginHistory, ActivityLog, UserLocation, PasswordResetToken, Follow,
} from "../models/index.js";
import { env } from "../config/env.js";
import { deleteImage } from "../services/upload.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const recomputeCommentCount = async (blogId) => {
  const count = await Comment.countDocuments({ blog: blogId, status: "visible", deletedAt: { $exists: false } });
  await Blog.updateOne({ _id: blogId }, { $set: { commentsCount: count } });
};

// A post and everything attached to it. Images inside the text are left to the orphan-image sweep,
// which checks every post before it deletes anything. Reports are kept: they are moderation records.
export const purgeBlog = async (blog) => {
  const id = blog._id;
  await Promise.all([
    Comment.deleteMany({ blog: id }),
    Like.deleteMany({ blog: id }),
    Bookmark.deleteMany({ blog: id }),
    ReadingHistory.deleteMany({ blog: id }),
    BlogView.deleteMany({ blog: id }),
    BlogDailyView.deleteMany({ blog: id }),
    Notification.deleteMany({ "resource.kind": "blog", "resource.id": id }),
  ]);
  await Blog.deleteOne({ _id: id });
  await deleteImage(blog.coverImage?.publicId);
};

// An account and all of its personal data. The audit log is kept on purpose: it is immutable.
export const purgeUser = async (user) => {
  const userId = user._id;

  // 1. their posts
  const blogs = await Blog.find({ author: userId }).select("coverImage");
  for (const blog of blogs) await purgeBlog(blog);

  // 2. their comments on other people's posts, and the replies to them, then repair the counters
  const comments = await Comment.find({ author: userId }).select("blog parent").lean();
  if (comments.length) {
    const topLevel = comments.filter((c) => !c.parent).map((c) => c._id);
    const affected = [...new Set(comments.map((c) => String(c.blog)))];
    await Comment.deleteMany({ $or: [{ author: userId }, { parent: { $in: topLevel } }] });
    for (const blogId of affected) await recomputeCommentCount(blogId);
  }

  // 3. their likes: take them back off the counters
  const likes = await Like.find({ user: userId }).select("blog").lean();
  if (likes.length) {
    await Blog.bulkWrite(
      likes.map((l) => ({ updateOne: { filter: { _id: l.blog }, update: { $inc: { likesCount: -1 } } } }))
    );
    await Like.deleteMany({ user: userId });
  }

  // 4. everything else personal
  await Promise.all([
    Bookmark.deleteMany({ user: userId }),
    ReadingHistory.deleteMany({ user: userId }),
    Session.deleteMany({ user: userId }),
    LoginHistory.deleteMany({ user: userId }),
    ActivityLog.deleteMany({ user: userId }),
    UserLocation.deleteMany({ user: userId }),
    PasswordResetToken.deleteMany({ user: userId }),
    UserPreference.deleteMany({ user: userId }),
    Follow.deleteMany({ $or: [{ follower: userId }, { following: userId }] }),
    Notification.deleteMany({ $or: [{ recipient: userId }, { sender: userId }] }),
  ]);

  // 5. pictures, then the account itself
  await deleteImage(user.avatar?.publicId);
  await deleteImage(user.coverPicture?.publicId);
  await User.deleteOne({ _id: userId });
};

// Returns how many things were removed. Small batches per run, so one run never takes long.
export const runRetention = async (now = new Date()) => {
  const cutoff = new Date(now.getTime() - env.retention.purgeAfterDays * DAY_MS);
  const counts = { users: 0, blogs: 0, comments: 0 };

  const users = await User.find({ deletedAt: { $lte: cutoff } }).limit(10);
  for (const user of users) {
    await purgeUser(user);
    counts.users++;
  }

  const blogs = await Blog.find({ deletedAt: { $lte: cutoff } }).select("coverImage").limit(50);
  for (const blog of blogs) {
    await purgeBlog(blog);
    counts.blogs++;
  }

  // soft-deleted comments were already taken off the counters when they were deleted
  counts.comments = (await Comment.deleteMany({ deletedAt: { $lte: cutoff } })).deletedCount;

  const total = counts.users + counts.blogs + counts.comments;
  if (total) console.log("[job:dataRetention] removed", counts);
  return total;
};