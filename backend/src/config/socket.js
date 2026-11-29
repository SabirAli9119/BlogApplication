import { Server } from "socket.io";
import { env } from "./env.js";
import { Session, User, Notification } from "../models/index.js";
import { ACCOUNT_STATUS } from "../constants/roles.js";
import { verifyAccessToken } from "../services/token.service.js";

const MAX_SOCKETS_PER_USER = 10;
const SESSION_CHECK_MS = 30 * 1000;

let io = null;
let timer = null;

const userRoom = (userId) => `user:${userId}`;
const sessionRoom = (sessionId) => `session:${sessionId}`;

const safeDecode = (value) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

// sockets don't go through cookie-parser, so read the Cookie header ourselves
const parseCookies = (header = "") =>
  Object.fromEntries(
    header
      .split(";")
      .map((part) => {
        const i = part.indexOf("=");
        return i < 0 ? null : [part.slice(0, i).trim(), safeDecode(part.slice(i + 1).trim())];
      })
      .filter(Boolean)
  );

// The same rules as the REST API: a valid token, a live session, an active account.
const identify = async (socket) => {
  const token = parseCookies(socket.handshake.headers.cookie).accessToken;
  if (!token) throw new Error("unauthorized");
  const payload = verifyAccessToken(token); // throws when invalid or expired

  const session = await Session.findOne({
    _id: payload.sid, user: payload.sub, revokedAt: null, expiresAt: { $gt: new Date() },
  }).select("_id").lean();
  if (!session) throw new Error("unauthorized");

  const user = await User.findOne({
    _id: payload.sub, status: ACCOUNT_STATUS.ACTIVE, deletedAt: { $exists: false },
  }).select("_id").lean();
  if (!user) throw new Error("unauthorized");

  return { userId: String(user._id), sessionId: String(session._id) };
};

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: env.clientUrl, credentials: true },
    maxHttpBufferSize: 10_000, // clients have nothing big to send
    // Cross-site WebSocket hijacking guard: a browser connection must come from our own frontend.
    allowRequest: (req, callback) => {
      const origin = req.headers.origin;
      callback(null, !origin || origin === env.clientUrl);
    },
  });

  io.use(async (socket, next) => {
    try {
      const identity = await identify(socket);
      const open = io.sockets.adapter.rooms.get(userRoom(identity.userId))?.size || 0;
      if (open >= MAX_SOCKETS_PER_USER) return next(new Error("too_many_connections"));
      Object.assign(socket.data, identity);
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", async (socket) => {
    socket.join([userRoom(socket.data.userId), sessionRoom(socket.data.sessionId)]);
    try {
      const count = await Notification.countDocuments({ recipient: socket.data.userId, isRead: false });
      socket.emit("unread-count", { count });
    } catch (err) {
      console.error("[socket] unread count failed:", err.message);
    }
  });

  // Safety net: drop any connection whose session has ended or expired (one query for all of them).
  timer = setInterval(async () => {
    try {
      const sockets = await io.fetchSockets();
      if (!sockets.length) return;
      const ids = [...new Set(sockets.map((s) => s.data.sessionId))];
      const live = await Session.find({ _id: { $in: ids }, revokedAt: null, expiresAt: { $gt: new Date() } })
        .select("_id")
        .lean();
      const valid = new Set(live.map((s) => String(s._id)));
      for (const s of sockets) if (!valid.has(s.data.sessionId)) s.disconnect(true);
    } catch (err) {
      console.error("[socket] session check failed:", err.message);
    }
  }, SESSION_CHECK_MS);
  timer.unref();

  return io;
};

export const isUserOnline = (userId) => Boolean(io?.sockets.adapter.rooms.get(userRoom(userId))?.size);

export const emitToUser = (userId, event, payload) => {
  io?.to(userRoom(userId)).emit(event, payload);
};

// called when a session is revoked
export const disconnectSession = async (sessionId) => {
  try {
    io?.in(sessionRoom(sessionId)).disconnectSockets(true);
  } catch (err) {
    console.error("[socket] disconnect failed:", err.message);
  }
};

// called when many sessions are revoked at once (keeping the one the person is using)
export const disconnectUserExcept = async (userId, exceptSessionId) => {
  if (!io) return;
  try {
    const sockets = await io.in(userRoom(userId)).fetchSockets();
    for (const s of sockets) {
      if (!exceptSessionId || s.data.sessionId !== String(exceptSessionId)) s.disconnect(true);
    }
  } catch (err) {
    console.error("[socket] disconnect failed:", err.message);
  }
};

export const closeSocket = (callback) => {
  clearInterval(timer);
  if (!io) return callback();
  io.close(() => callback()); // also closes the HTTP server
  io = null;
};