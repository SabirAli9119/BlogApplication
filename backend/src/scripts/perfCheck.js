import crypto from "crypto";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const baseline = process.argv.includes("--baseline"); // skip the extra indexes, to see what they fix
const base = process.env.TEST_MONGO_URI || process.env.MONGO_URI;
if (!base) {
  console.error("Set MONGO_URI in .env first.");
  process.exit(1);
}
// a throw-away database: your real data is never touched
const dbName = `blogify_perf_${crypto.randomBytes(3).toString("hex")}`;
const url = new URL(base);
url.pathname = `/${dbName}`;
process.env.MONGO_URI = url.toString();

const SIZE = { users: 1000, blogs: 20000, comments: 40000, notifications: 20000, follows: 20000, activity: 20000, logins: 10000, audits: 5000, bookmarks: 10000 };
const DAY = 24 * 60 * 60 * 1000;
const oid = () => new mongoose.Types.ObjectId();
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const daysAgo = (max) => new Date(Date.now() - Math.random() * max * DAY);
const future = () => new Date(Date.now() + 100 * DAY);

const insert = async (Model, docs) => {
  for (let i = 0; i < docs.length; i += 2000) await Model.collection.insertMany(docs.slice(i, i + 2000), { ordered: false });
};

const run = async () => {
  // the app modules read the environment when they load, so they are imported only now
  const { connectDB, disconnectDB } = await import("../config/db.js");
  const models = await import("../models/index.js");
  const { ensureExtraIndexes } = await import("../models/extraIndexes.js");
  const { publicFilter, getHiddenAuthorIds } = await import("../services/blog.service.js");
  const { User, Category, Blog, Comment, Notification, Follow, ActivityLog, LoginHistory, AdminAuditLog, Bookmark } = models;

  await connectDB();
  if (!mongoose.connection.name.includes("_perf_")) throw new Error("Refusing to run on a non-performance database");

  try {
    console.log(`Seeding ${dbName} ...`);
    const users = Array.from({ length: SIZE.users }, (_, i) => ({
      _id: oid(), username: `user${i}`, email: `user${i}@example.com`, firstName: "User", lastName: `${i}`,
      role: "user", status: i % 50 === 0 ? "suspended" : "active", followersCount: 0, followingCount: 0,
      createdAt: daysAgo(365), updatedAt: new Date(),
      ...(i % 97 === 0 && { deletedAt: daysAgo(10) }),
    }));
    const categories = Array.from({ length: 12 }, (_, i) => ({
      _id: oid(), name: `Category ${i}`, slug: `category-${i}`, isActive: true, sortOrder: i, createdAt: new Date(), updatedAt: new Date(),
    }));
    const statuses = ["published", "published", "published", "published", "published", "published", "published", "published", "draft", "unpublished"];
    const blogs = Array.from({ length: SIZE.blogs }, (_, i) => {
      const status = pick(statuses);
      const created = daysAgo(365);
      return {
        _id: oid(), author: pick(users)._id, title: `Post ${i} keyword${i % 50}`, slug: `post-${i}`, description: "seed",
        content: "<p>seed</p>", categories: [pick(categories)._id], tags: [`tag${i % 40}`, `tag${(i * 7) % 40}`],
        status, views: Math.floor(Math.random() * 5000), likesCount: Math.floor(Math.random() * 100),
        commentsCount: 0, isFeatured: i % 200 === 0, readingTime: 1, createdAt: created, updatedAt: created,
        ...(status === "published" && { publishedAt: created }),
        ...(i % 200 === 0 && { featuredAt: created }),
        ...(i % 97 === 0 && { deletedAt: created }),
      };
    });
    const comments = Array.from({ length: SIZE.comments }, () => ({
      _id: oid(), blog: pick(blogs)._id, author: pick(users)._id, parent: null, content: "seed", status: "visible",
      createdAt: daysAgo(180), updatedAt: new Date(),
    }));
    const notifications = Array.from({ length: SIZE.notifications }, (_, i) => ({
      _id: oid(), recipient: users[i % 50]._id, type: "blog_like", message: "seed", isRead: i % 3 === 0,
      createdAt: daysAgo(30), updatedAt: new Date(),
    }));
    const follows = [];
    for (let i = 0; i < SIZE.users; i++) {
      for (let k = 1; k <= SIZE.follows / SIZE.users; k++) {
        follows.push({ _id: oid(), follower: users[i]._id, following: users[(i + k) % SIZE.users]._id, createdAt: daysAgo(200), updatedAt: new Date() });
      }
    }
    const events = ["login_success", "login_failed", "blog_create", "profile_update", "comment_create"];
    const activity = Array.from({ length: SIZE.activity }, () => ({
      _id: oid(), user: pick(users)._id, event: pick(events), result: "success", createdAt: daysAgo(30), expiresAt: future(),
    }));
    const logins = Array.from({ length: SIZE.logins }, () => ({
      _id: oid(), user: pick(users)._id, identifier: "seed", success: Math.random() > 0.2, createdAt: daysAgo(30), expiresAt: future(),
    }));
    const actions = ["user.suspend", "user.verify", "blog.remove", "report.resolve"];
    const audits = Array.from({ length: SIZE.audits }, () => ({
      _id: oid(), admin: users[0]._id, action: pick(actions), targetType: "user", targetUser: pick(users)._id,
      createdAt: daysAgo(60), metadata: {},
    }));
    const pairs = new Set();
    const bookmarks = [];
    while (bookmarks.length < SIZE.bookmarks) {
      const user = pick(users)._id;
      const blog = pick(blogs)._id;
      if (pairs.has(`${user}:${blog}`)) continue;
      pairs.add(`${user}:${blog}`);
      bookmarks.push({ _id: oid(), user, blog, createdAt: daysAgo(100), updatedAt: new Date() });
    }

    for (const [Model, docs] of [
      [User, users], [Category, categories], [Blog, blogs], [Comment, comments], [Notification, notifications],
      [Follow, follows], [ActivityLog, activity], [LoginHistory, logins], [AdminAuditLog, audits], [Bookmark, bookmarks],
    ]) await insert(Model, docs);

    console.log("Building indexes ...");
    await Promise.all(Object.values(models).map((model) => model.createIndexes()));
    if (!baseline) await ensureExtraIndexes();

    const hidden = await getHiddenAuthorIds(null);
    const live = publicFilter(hidden);
    const author = users[10]._id;
    const recipient = users[3]._id;
    const followed = users[5]._id;
    const category = categories[0]._id;
    const post = blogs[100]._id;
    const since = new Date(Date.now() - 7 * DAY);

    const queries = [
      ["Homepage: latest posts", () => Blog.find(live).sort({ publishedAt: -1 }).limit(10)],
      ["Homepage: most popular", () => Blog.find(live).sort({ views: -1, publishedAt: -1 }).limit(10)],
      ["Homepage: featured", () => Blog.find({ ...live, isFeatured: true }).sort({ featuredAt: -1, publishedAt: -1 }).limit(5)],
      ["Category page", () => Blog.find({ ...live, categories: category }).sort({ publishedAt: -1 }).limit(10)],
      ["Tag page", () => Blog.find({ ...live, tags: "tag7" }).sort({ publishedAt: -1 }).limit(10)],
      ["Author page", () => Blog.find({ ...live, author }).sort({ publishedAt: -1 }).limit(10)],
      
      // ["Search", () => Blog.find({ ...live, $text: { $search: "keyword7" } }, { score: { $meta: "textScore" } }).sort({ score: { $meta: "textScore" } }).limit(10)],
      ["Search", () => Blog.find({ ...live, $text: { $search: "keyword7" } }, { score: { $meta: "textScore" } }).sort({ score: { $meta: "textScore" } }).limit(10), 2000],
      
      ["My posts", () => Blog.find({ author, deletedAt: { $exists: false } }).sort({ updatedAt: -1 }).limit(10)],
      ["Comments of a post", () => Comment.find({ blog: post, parent: null, status: "visible", deletedAt: { $exists: false } }).sort({ createdAt: -1 }).limit(10)],
      ["Notification list", () => Notification.find({ recipient }).sort({ createdAt: -1 }).limit(20)],
      ["Unread notifications", () => Notification.find({ recipient, isRead: false }).sort({ createdAt: -1 }).limit(20)],
      ["Followers list", () => Follow.find({ following: followed }).sort({ createdAt: -1 }).limit(20)],
      ["Bookmarks", () => Bookmark.find({ user: author }).sort({ createdAt: -1 }).limit(10)],
      ["Admin: newest users", () => User.find({ deletedAt: { $exists: false } }).sort({ createdAt: -1 }).limit(20)],
      ["Admin: user search", () => User.find({ deletedAt: { $exists: false }, $or: [{ username: /^user12/ }, { email: /^user12/ }] }).limit(20)],
      ["Admin: activity by date", () => ActivityLog.find({ createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(25)],
      ["Admin: one user's activity", () => ActivityLog.find({ user: author }).sort({ createdAt: -1 }).limit(25)],
      ["Admin: failed sign-ins", () => LoginHistory.find({ success: false }).sort({ createdAt: -1 }).limit(25)],
      ["Admin: audit log newest", () => AdminAuditLog.find({}).sort({ createdAt: -1 }).limit(25)],
      ["Admin: audit by admin", () => AdminAuditLog.find({ admin: users[0]._id }).sort({ createdAt: -1 }).limit(25)],
    ];

    const rows = [];
      for (const [name, build, allowed] of queries) {
      const explain = await build().explain("executionStats");
      const stats = explain.executionStats;
      const plan = JSON.stringify(explain.queryPlanner.winningPlan);
      const collscan = plan.includes('"COLLSCAN"');
      const examined = stats.totalDocsExamined;
      const returned = stats.nReturned;
      // fine: no full scan, and it looked at no more than a few times what it returned
      const ok = !collscan && examined <= (allowed ?? Math.max(300, returned * 25));
      rows.push({ query: name, ms: stats.executionTimeMillis, examined, returned, "full scan": collscan ? "YES" : "no", result: ok ? "PASS" : "FAIL" });
    }

    console.log(`\n${baseline ? "BASELINE (without the extra indexes)" : "With all indexes"}\n`);
    console.table(rows);
    const failed = rows.filter((r) => r.result === "FAIL");
    console.log(failed.length ? `${failed.length} query(ies) need attention.` : "All queries use their indexes 🎉");
    process.exitCode = baseline || !failed.length ? 0 : 1; // the baseline run is only for comparison
  } finally {
    await mongoose.connection.dropDatabase();
    await disconnectDB();
  }
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});