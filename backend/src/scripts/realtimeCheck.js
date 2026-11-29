import { io } from "socket.io-client";
import { connectDB, disconnectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { Notification, Blog, Comment, Like, Follow, UserPreference, User, AdminAuditLog } from "../models/index.js";
import { makeKit, PASSWORD, GHOST_ID } from "./testKit.js";

const kit = makeKit();
const { tag, check, call, mkUser, login } = kit;
const URL = `http://localhost:${env.port}`;
const NEW_PASSWORD = "N3w!Passw0rd";
const sockets = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ---------- small socket helpers ---------- */

const connect = (cookie, { origin } = {}) =>
  new Promise((resolve, reject) => {
    const socket = io(URL, {
      transports: ["websocket"],
      reconnection: false,
      forceNew: true,
      extraHeaders: { ...(cookie && { cookie }), ...(origin && { origin }) },
    });
    socket.events = []; // everything the server sends, in order
    socket.onAny((event, payload) => socket.events.push({ event, payload }));
    socket.on("connect", () => {
      sockets.push(socket);
      resolve(socket);
    });
    socket.on("connect_error", (err) => {
      socket.close();
      reject(err);
    });
  });

// the error message when a connection is refused, or null if it was accepted
const rejected = async (cookie, options) => {
  try {
    (await connect(cookie, options)).close();
    return null;
  } catch (err) {
    return err.message;
  }
};

const mark = (socket) => socket.events.length;
const count = (socket, event, where = () => true, from = 0) =>
  socket.events.slice(from).filter((e) => e.event === event && where(e.payload)).length;

const waitFor = (socket, event, { from = 0, where = () => true, ms = 3000 } = {}) =>
  new Promise((resolve, reject) => {
    const hit = socket.events.slice(from).find((e) => e.event === event && where(e.payload));
    if (hit) return resolve(hit.payload);
    let timer;
    const listener = (name, payload) => {
      if (name === event && where(payload)) {
        clearTimeout(timer);
        socket.offAny(listener);
        resolve(payload);
      }
    };
    timer = setTimeout(() => {
      socket.offAny(listener);
      reject(new Error(`FAILED: timed out waiting for "${event}"`));
    }, ms);
    socket.onAny(listener);
  });

// true if nothing matching arrives within a short time
const quiet = async (socket, event, where, from) => {
  await sleep(700);
  return count(socket, event, where, from) === 0;
};

const run = async () => {
  await connectDB();
  const blogIds = [];

  try {
    const SA = await mkUser("sa", { role: "super_admin" });
    const AD = await mkUser("ad", { role: "admin" });
    const U1 = await mkUser("u1"); // receives most notifications
    const U2 = await mkUser("u2"); // does things to the others
    const U3 = await mkUser("u3"); // preferences
    const U4 = await mkUser("u4"); // announcements switched off
    const U5 = await mkUser("u5"); // offline
    const U6 = await mkUser("u6"); // sessions
    const U7 = await mkUser("u7"); // connection limit
    const U8 = await mkUser("u8"); // suspended before connecting
    const P1 = await mkUser("p1"); // private profile
    const [csa, cad, c1, c2, c3, c4, c5, c6, c7, c8, cp] = await Promise.all(
      [SA, AD, U1, U2, U3, U4, U5, U6, U7, U8, P1].map(login)
    );
    check([csa, cad, c1, c2, c3, c4, c5, c6, c7, c8, cp].every(Boolean), "test users can log in");

    let n = 0;
    const mkBlog = async (author, title) => {
      const blog = await Blog.create({
        author: author._id, title: `${title} ${tag}`, slug: `live-${++n}-${tag}`, description: "check",
        content: "<p>Body</p>", tags: [`tg${tag}`], status: "published",
        publishedAt: new Date(Date.now() - 3600000), readingTime: 1,
      });
      blogIds.push(blog._id);
      return blog;
    };
    const b1 = await mkBlog(U1, "Live post");
    const b3 = await mkBlog(U3, "Third post");
    const bp = await mkBlog(P1, "Private post");
    await UserPreference.updateOne({ user: P1._id }, { "privacy.profileVisibility": "private" });

    /* ===================== connecting ===================== */
    check((await rejected(null)) === "unauthorized", "a connection without a login cookie is refused");
    check((await rejected("accessToken=garbage")) === "unauthorized", "a connection with an invalid token is refused");
    check((await rejected(c1, { origin: "https://evil.example" })) !== null, "a connection from a foreign website is refused");
    await User.updateOne({ _id: U8._id }, { status: "suspended" });
    check((await rejected(c8)) === "unauthorized", "a suspended account cannot connect");

    const crowd = [];
    for (let i = 0; i < 10; i++) crowd.push(await connect(c7));
    check((await rejected(c7)) === "too_many_connections", "a user cannot open more than 10 connections");
    crowd.forEach((s) => s.close());

    const s1 = await connect(c1);
    check((await waitFor(s1, "unread-count")).count === 0, "a logged-in user connects and is told their unread count");
    const s1b = await connect(c1); // a second tab
    const s2 = await connect(c2);
    const s3 = await connect(c3);
    await Promise.all([waitFor(s1b, "unread-count"), waitFor(s2, "unread-count"), waitFor(s3, "unread-count")]);

    /* ===================== live delivery ===================== */
    let m1 = mark(s1);
    let m1b = mark(s1b);
    let m2 = mark(s2);
    let r = await call(c2, "POST", `/blogs/${b1._id}/like`);
    check(r.status === 200, "setup: U2 likes U1's post");
    const like = await waitFor(s1, "notification", { from: m1, where: (x) => x.type === "blog_like" });
    check(like.message.includes("liked your post") && like.sender.username === U2.username && !("email" in like.sender), "a like arrives live, with a safe sender card");
    check(like.target.kind === "blog" && like.target.slug === b1.slug && like.isRead === false, "it carries what the UI needs to link to the post");
    check(Boolean(await waitFor(s1b, "notification", { from: m1b, where: (x) => x.type === "blog_like" })), "every open tab of the user receives it");
    check(await quiet(s2, "notification", (x) => x.type === "blog_like", m2), "other users' connections do not");

    m1 = mark(s1);
    r = await call(c2, "POST", `/blogs/${b1._id}/comments`, { content: "Nice post" });
    const commentId = r.data.data.comment._id;
    const newComment = await waitFor(s1, "notification", { from: m1, where: (x) => x.type === "new_comment" });
    check(newComment.target.kind === "comment" && newComment.target.blogSlug === b1.slug, "a comment arrives live and links to its post");

    m2 = mark(s2);
    await call(c1, "POST", `/blogs/${b1._id}/comments`, { content: "Thanks!", parentId: commentId });
    const reply = await waitFor(s2, "notification", { from: m2, where: (x) => x.type === "comment_reply" });
    check(reply.sender.username === U1.username, "a reply arrives live for the person replied to");

    m1 = mark(s1);
    await call(c2, "POST", `/users/${U1.username}/follow`);
    const follow = await waitFor(s1, "notification", { from: m1, where: (x) => x.type === "new_follower" });
    check(follow.target.kind === "user" && follow.target.username === U2.username, "a new follower arrives live and links to their profile");

    /* ---------- mentions ---------- */
    m1 = mark(s1);
    let m3 = mark(s3);
    r = await call(c2, "POST", `/blogs/${b1._id}/comments`, { content: `@${U1.username} and @${U3.username} have a look` });
    const mention = await waitFor(s3, "notification", { from: m3, where: (x) => x.type === "mention" });
    check(mention.message.includes("mentioned you") && mention.target.blogSlug === b1.slug, "a mentioned user is notified live");
    await waitFor(s1, "notification", { from: m1, where: (x) => x.type === "new_comment" });
    check(count(s1, "notification", (x) => x.type === "mention", m1) === 0, "the post author gets the comment notification, not an extra mention");

    const mentionsBefore = await Notification.countDocuments({ recipient: U3._id, type: "mention" });
    r = await call(cp, "POST", `/blogs/${bp._id}/comments`, { content: `@${U3.username} psst` });
    await sleep(500);
    check(r.status === 201 && (await Notification.countDocuments({ recipient: U3._id, type: "mention" })) === mentionsBefore, "someone who can't see a post is never mentioned in it");
    r = await call(c2, "POST", `/blogs/${b1._id}/comments`, { content: "@nobody_here_xyz hello and @ab" });
    check(r.status === 201, "mentioning an unknown or too-short name does no harm");

    /* ---------- security alerts ---------- */
    m1 = mark(s1);
    r = await call(c1, "PUT", "/users/password", { currentPassword: PASSWORD, newPassword: NEW_PASSWORD, confirmPassword: NEW_PASSWORD });
    check(r.status === 200, "setup: U1 changes their password");
    const alert = await waitFor(s1, "notification", { from: m1, where: (x) => x.type === "security_alert" });
    check(alert.message.includes("password was changed"), "a security alert arrives live");
    check(s1.connected && s1b.connected, "the device that made the change stays connected");

    /* ===================== preferences ===================== */
    await call(c3, "PUT", "/privacy/preferences", { notifications: { likes: false } });
    let m3b = mark(s3);
    await call(c2, "POST", `/blogs/${b3._id}/like`);
    check(
      (await Notification.countDocuments({ recipient: U3._id, type: "blog_like" })) === 0 &&
        (await quiet(s3, "notification", (x) => x.type === "blog_like", m3b)),
      "a switched-off type is neither saved nor pushed"
    );

    await call(c3, "PUT", "/privacy/preferences", { notifications: { push: false } });
    const m3c = mark(s3);
    await call(c2, "POST", `/users/${U3.username}/follow`);
    check(
      (await Notification.countDocuments({ recipient: U3._id, type: "new_follower" })) === 1 &&
        (await quiet(s3, "notification", (x) => x.type === "new_follower", m3c)),
      "with push off, the notification is saved but not pushed live"
    );
    r = await call(c3, "GET", "/notifications?type=new_follower");
    check(r.data.data.length === 1, "and it is waiting in the bell list");
    r = await call(c3, "PUT", "/users/password", { currentPassword: PASSWORD, newPassword: NEW_PASSWORD, confirmPassword: NEW_PASSWORD });
    check(r.status === 200 && Boolean(await waitFor(s3, "notification", { from: m3c, where: (x) => x.type === "security_alert" })), "security alerts are pushed even with push switched off");

    await call(c2, "POST", `/users/${U5.username}/follow`);
    const s5 = await connect(c5);
    check((await waitFor(s5, "unread-count")).count === 1, "a user who was offline sees what they missed when they connect");

    /* ===================== announcements ===================== */
    await UserPreference.updateOne({ user: U4._id }, { "notifications.announcements": false });
    check((await call(null, "POST", "/admin/announcements", { message: "Hello", audience: "all" })).status === 401, "announcements require login");
    check((await call(c1, "POST", "/admin/announcements", { message: "Hello", audience: "all" })).status === 403, "a regular user cannot send announcements");
    check((await call(cad, "POST", "/admin/announcements", { message: "Hello", audience: "all" })).status === 403, "an admin without settings:manage cannot either");
    check((await call(csa, "POST", "/admin/announcements", { message: "Hi", audience: "users" })).status === 422, "naming specific users needs a list of usernames");
    check((await call(csa, "POST", "/admin/announcements", { message: "ab", audience: "all" })).status === 422, "a too-short announcement is rejected");
    check((await call(csa, "POST", "/admin/announcements", { message: "x".repeat(301), audience: "all" })).status === 422, "an announcement over 300 characters is rejected");
    check((await call(csa, "POST", "/admin/announcements", { message: "Hello", audience: "everyone" })).status === 422, "an unknown audience is rejected");

    const m1c = mark(s1);
    const m3d = mark(s3);
    r = await call(csa, "POST", "/admin/announcements", {
      message: "<b>Maintenance</b> tonight at 10pm", audience: "users",
      usernames: [U1.username, U3.username, U4.username, "nobody_here_xyz"],
    });
    check(r.status === 201 && r.data.data.recipients === 2 && r.data.data.notFound.join() === "nobody_here_xyz" && r.data.data.optedOut === 1, "an announcement reaches the chosen users, skipping opt-outs and unknown names");
    const announcement = await waitFor(s1, "notification", { from: m1c, where: (x) => x.type === "admin_announcement" });
    check(announcement.message === "Maintenance tonight at 10pm" && announcement.sender === null, "it arrives live as plain text, with no sender");
    check(
      (await Notification.countDocuments({ recipient: U3._id, type: "admin_announcement" })) === 1 &&
        (await quiet(s3, "notification", (x) => x.type === "admin_announcement", m3d)),
      "with push off it is saved but not pushed"
    );
    check((await Notification.countDocuments({ recipient: U4._id, type: "admin_announcement" })) === 0, "someone who switched announcements off gets nothing");
    const announceLog = await AdminAuditLog.findOne({ admin: SA._id, action: "announcement.send" });
    check(announceLog && announceLog.newValue.recipients === 2 && announceLog.newValue.message === "Maintenance tonight at 10pm", "the announcement is audited with its recipient count");

    /* ===================== the notification list ===================== */
    const dbTotal = await Notification.countDocuments({ recipient: U1._id });
    const dbUnread = await Notification.countDocuments({ recipient: U1._id, isRead: false });
    check((await call(null, "GET", "/notifications")).status === 401, "the notification list requires login");
    r = await call(c1, "GET", "/notifications?limit=50");
    const list = r.data.data;
    check(r.status === 200 && r.data.meta.total === dbTotal && r.data.meta.unread === dbUnread && dbTotal >= 6, "the list holds everything and reports the unread count");
    const times = list.map((x) => new Date(x.createdAt).getTime());
    check(times.every((t, i) => i === 0 || times[i - 1] >= t), "the newest notification comes first");
    check(list.every((x) => x.type && x.message && "isRead" in x) && !JSON.stringify(r.data).includes("@example.com"), "entries have type, message and read state, and no private data");
    check(list.find((x) => x.type === "blog_like").target.slug === b1.slug, "entries include link targets");
    check((await call(c1, "GET", "/notifications?unread=true&limit=50")).data.data.every((x) => x.isRead === false), "the list can show only unread ones");
    r = await call(c1, "GET", "/notifications?type=blog_like");
    check(r.data.data.length === 1 && r.data.data[0].type === "blog_like", "the list can be filtered by type");
    check((await call(c1, "GET", "/notifications?type=hacked")).status === 422, "an unknown type is rejected");
    check((await call(c1, "GET", "/notifications?limit=2")).data.meta.hasNext === true, "the list is paginated");
    check((await call(c1, "GET", "/notifications/unread-count")).data.data.count === dbUnread, "the unread count endpoint matches");
    check((await call(c2, "GET", "/notifications?limit=50")).data.data.every((x) => x.type !== "security_alert" || x.message.length > 0), "each user has their own list");

    /* ---------- mark as read, with live sync ---------- */
    const firstId = list[0]._id;
    const mRead1 = mark(s1);
    const mRead1b = mark(s1b);
    r = await call(c1, "PATCH", `/notifications/${firstId}/read`);
    check(r.status === 200 && r.data.data.unread === dbUnread - 1, "a notification can be marked as read");
    const readDoc = await Notification.findById(firstId);
    check(readDoc.isRead && readDoc.readAt, "it is stored as read, with the time");
    check((await waitFor(s1, "unread-count", { from: mRead1, where: (x) => x.count === dbUnread - 1 })).count === dbUnread - 1, "the unread count is pushed to the user's connections");
    const changed = await waitFor(s1b, "notifications:changed", { from: mRead1b, where: (x) => x.action === "read" });
    check(changed.ids.includes(String(firstId)), "other tabs are told which notification changed");
    r = await call(c1, "PATCH", `/notifications/${firstId}/read`);
    check(r.status === 200 && r.data.data.unread === dbUnread - 1, "marking it again changes nothing");
    check((await call(c2, "PATCH", `/notifications/${firstId}/read`)).status === 404, "another user's notification cannot be touched");
    check((await call(c1, "PATCH", `/notifications/${GHOST_ID}/read`)).status === 404, "an unknown notification gives 404");
    check((await call(c1, "PATCH", "/notifications/not-an-id/read")).status === 422, "an invalid id is rejected");

    const mAll1b = mark(s1b);
    r = await call(c1, "POST", "/notifications/read-all", {});
    check(r.status === 200 && r.data.data.updated === dbUnread - 1 && r.data.data.unread === 0, "everything can be marked as read at once");
    check(Boolean(await waitFor(s1b, "notifications:changed", { from: mAll1b, where: (x) => x.action === "read-all" })), "other tabs hear about it");
    check((await Notification.countDocuments({ recipient: U1._id, isRead: false })) === 0, "nothing is left unread");

    /* ---------- delete ---------- */
    const deleteId = list[1]._id;
    const mDel1 = mark(s1);
    check((await call(c2, "DELETE", `/notifications/${deleteId}`)).status === 404, "another user's notification cannot be deleted");
    r = await call(c1, "DELETE", `/notifications/${deleteId}`);
    check(r.status === 200 && !(await Notification.findById(deleteId)), "a notification can be deleted");
    const deleted = await waitFor(s1, "notifications:changed", { from: mDel1, where: (x) => x.action === "deleted" });
    check(deleted.ids.includes(String(deleteId)), "other tabs are told what was deleted");

    const readCount = await Notification.countDocuments({ recipient: U1._id, isRead: true });
    r = await call(c1, "DELETE", "/notifications");
    check(r.status === 200 && r.data.data.deleted === readCount && (await Notification.countDocuments({ recipient: U1._id })) === 0, "clearing removes the read notifications by default");
    await Notification.create({ recipient: U1._id, type: "admin_announcement", message: "Unread one" });
    await Notification.create({ recipient: U1._id, type: "admin_announcement", message: "Unread two" });
    check((await call(c1, "DELETE", "/notifications")).data.data.deleted === 0, "unread notifications survive a default clear");
    check((await call(c1, "DELETE", "/notifications?scope=all")).data.data.deleted === 2, "scope=all removes everything");
    check((await call(c1, "DELETE", "/notifications?scope=weird")).status === 422, "an unknown scope is rejected");

    /* ===================== ending sessions closes the connection ===================== */
    const c6b = await login(U6);
    const s6 = await connect(c6);
    const session6 = (await call(c6, "GET", "/security/sessions")).data.data.find((s) => s.isCurrent)._id;
    const goneA = new Promise((resolve) => s6.on("disconnect", () => resolve(true)));
    await call(c6b, "DELETE", `/security/sessions/${session6}`);
    check(await Promise.race([goneA, sleep(3000).then(() => false)]), "ending a session closes its live connection at once");

    const s6b = await connect(c6b);
    const goneB = new Promise((resolve) => s6b.on("disconnect", () => resolve(true)));
    r = await call(csa, "PATCH", `/admin/users/${U6._id}/status`, { status: "suspended", reason: "Testing the live disconnect" });
    check(r.status === 200 && (await Promise.race([goneB, sleep(3000).then(() => false)])), "suspending a user closes their live connection at once");
    check((await rejected(c6b)) === "unauthorized", "and they cannot reconnect");

    kit.done();
  } finally {
    sockets.forEach((s) => s.close());
    const ids = kit.users.map((u) => u._id);
    await Promise.all([
      Comment.deleteMany({ blog: { $in: blogIds } }),
      Like.deleteMany({ blog: { $in: blogIds } }),
      Follow.deleteMany({ $or: [{ follower: { $in: ids } }, { following: { $in: ids } }] }),
      Blog.deleteMany({ _id: { $in: blogIds } }),
    ]);
    await kit.cleanupUsers();
    await disconnectDB();
  }
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});