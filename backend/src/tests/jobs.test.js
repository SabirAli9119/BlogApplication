import { describe, test, expect, beforeAll, afterAll } from "@jest/globals";
import { startTestApp, stopTestApp, createUser } from "./helpers/setup.js";

let ctx;
const DAY = 24 * 60 * 60 * 1000;

beforeAll(async () => {
  ctx = await startTestApp();
});
afterAll(async () => {
  await stopTestApp(ctx);
});

describe("lifting expired suspensions", () => {
  test("ends suspensions and bans whose time is over, and nothing else", async () => {
    const { User, Notification } = ctx.models;
    const past = new Date(Date.now() - 1000);
    const expired = await createUser(ctx.models, "expired", { status: "suspended", statusUntil: past, statusReason: "x" });
    const bannedOver = await createUser(ctx.models, "bannedover", { status: "banned", statusUntil: past });
    const later = await createUser(ctx.models, "later", { status: "suspended", statusUntil: new Date(Date.now() + DAY) });
    const forever = await createUser(ctx.models, "forever", { status: "banned" });

    const { liftExpiredSuspensions } = await import("../jobs/liftExpiredSuspensions.job.js");
    expect(await liftExpiredSuspensions()).toBe(2);

    const reloaded = (user) => User.findById(user._id);
    expect((await reloaded(expired)).status).toBe("active");
    expect((await reloaded(expired)).statusUntil).toBeUndefined();
    expect((await reloaded(bannedOver)).status).toBe("active");
    expect((await reloaded(later)).status).toBe("suspended");
    expect((await reloaded(forever)).status).toBe("banned");
    expect(await Notification.countDocuments({ recipient: expired._id })).toBe(1);

    expect(await liftExpiredSuspensions()).toBe(0); // nothing left to do
  });
});

describe("data retention", () => {
  test("permanently removes what was deleted long ago, repairs the counters and leaves recent deletions alone", async () => {
    const { User, Blog, Comment, Like, Bookmark, UserPreference, Session } = ctx.models;
    const keep = await createUser(ctx.models, "keep");
    const gone = await createUser(ctx.models, "gone", { deletedAt: new Date(Date.now() - 31 * DAY) });
    const recent = await createUser(ctx.models, "recent", { deletedAt: new Date(Date.now() - 5 * DAY) });

    const mkPost = (author, extra = {}) =>
      Blog.create({
        author: author._id, title: "T", slug: `s-${Math.random().toString(36).slice(2)}`, content: "<p>x</p>",
        status: "published", publishedAt: new Date(), ...extra,
      });
    const keptPost = await mkPost(keep, { likesCount: 1, commentsCount: 2 });
    const gonePost = await mkPost(gone);
    const oldDeleted = await mkPost(keep, { deletedAt: new Date(Date.now() - 31 * DAY) });
    const newDeleted = await mkPost(keep, { deletedAt: new Date(Date.now() - 5 * DAY) });

    // the departing user left a like, a bookmark and a comment (which got a reply) on a post that stays
    await Like.create({ user: gone._id, blog: keptPost._id });
    await Bookmark.create({ user: gone._id, blog: keptPost._id });
    const theirs = await Comment.create({ blog: keptPost._id, author: gone._id, content: "c" });
    await Comment.create({ blog: keptPost._id, author: keep._id, parent: theirs._id, content: "reply" });
    await Comment.create({ blog: oldDeleted._id, author: keep._id, content: "under a purged post" });
    await Session.create({
      user: gone._id, refreshTokenHash: "h", family: "f", expiresAt: new Date(Date.now() + DAY),
    });

    const { runRetention } = await import("../jobs/dataRetention.job.js");
    expect(await runRetention()).toBeGreaterThan(0);

    expect(await User.findById(gone._id)).toBeNull();
    expect(await UserPreference.countDocuments({ user: gone._id })).toBe(0);
    expect(await Session.countDocuments({ user: gone._id })).toBe(0);
    expect(await Bookmark.countDocuments({ user: gone._id })).toBe(0);
    expect(await Blog.findById(gonePost._id)).toBeNull();
    expect(await Blog.findById(oldDeleted._id)).toBeNull();
    expect(await Comment.countDocuments({ blog: oldDeleted._id })).toBe(0);

    expect(await Blog.findById(newDeleted._id)).not.toBeNull(); // still inside its restore window
    expect(await User.findById(recent._id)).not.toBeNull();
    expect(await User.findById(keep._id)).not.toBeNull();

    const kept = await Blog.findById(keptPost._id);
    expect(kept.likesCount).toBe(0); // their like came off the counter
    expect(kept.commentsCount).toBe(0); // their comment and the reply under it are gone

    expect(await runRetention()).toBe(0); // running it again does nothing
  });
});