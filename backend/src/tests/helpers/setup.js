import fs from "fs/promises";
import os from "os";
import path from "path";
import crypto from "crypto";
import dotenv from "dotenv";
import mongoose from "mongoose";
import supertest from "supertest";
import { jest } from "@jest/globals";

dotenv.config({ quiet: true });

export const PASSWORD = "Str0ng!Pass1";
export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64"
);

// Starts the real app against a brand-new, throw-away database.
export const startTestApp = async () => {
  const base = process.env.TEST_MONGO_URI || process.env.MONGO_URI;
  if (!base) throw new Error("Set MONGO_URI (or TEST_MONGO_URI) in .env to run the tests");

  const dbName = `blogify_test_${crypto.randomBytes(4).toString("hex")}`;
  const url = new URL(base);
  url.pathname = `/${dbName}`;
  const uploadDir = path.join(os.tmpdir(), `blogify-${dbName}`);

  // set BEFORE the app is imported, because the app reads these when it loads
  Object.assign(process.env, {
    NODE_ENV: "test",
    MONGO_URI: url.toString(),
    JWT_ACCESS_SECRET: "test_access_secret_".padEnd(40, "a"),
    JWT_REFRESH_SECRET: "test_refresh_secret_".padEnd(40, "b"),
    BCRYPT_ROUNDS: "4",
    UPLOAD_DIR: uploadDir,
    CLIENT_URL: "http://localhost:5173",
    SERVER_URL: "http://localhost:5000",
    REQUIRE_EMAIL_VERIFICATION: "false",
    CLOUDINARY_CLOUD_NAME: "", CLOUDINARY_API_KEY: "", CLOUDINARY_API_SECRET: "", // never upload for real in tests
    SMTP_HOST: "", // never send real email in tests
  });
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "warn").mockImplementation(() => {});

  const ctx = { dbName, uploadDir };
  try {
    const { default: app } = await import("../../app.js");
    const { connectDB } = await import("../../config/db.js");
    const models = await import("../../models/index.js");
    const { ensureExtraIndexes } = await import("../../models/extraIndexes.js");

    await connectDB();
    await Promise.all(Object.values(models).map((model) => model.createIndexes()));
    await ensureExtraIndexes();
    return { ...ctx, app, models };
  } catch (err) {
    await stopTestApp(ctx).catch(() => {}); // don't leave a half-built test database behind
    throw err;
  }
};

export const stopTestApp = async (ctx) => {
  if (!ctx) return; // setup failed before it finished: nothing to clean up
  const { dbName, uploadDir } = ctx;
  if (!dbName.includes("_test_")) throw new Error("Refusing to drop a database that isn't a test database");
  try {
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  } finally {
    await mongoose.disconnect();
    await fs.rm(uploadDir, { recursive: true, force: true });
    jest.restoreAllMocks();
  }
};

// the Role and Permission documents the admin features need (what `npm run seed:roles` creates)
export const seedAccessControl = async ({ Role, Permission }) => {
  const { ALL_PERMISSIONS, DEFAULT_ADMIN_PERMISSIONS } = await import("../../constants/permissions.js");
  const docs = await Permission.insertMany(ALL_PERMISSIONS.map((key) => ({ key, group: key.split(":")[0] })));
  const id = Object.fromEntries(docs.map((d) => [d.key, d._id]));
  await Role.insertMany([
    { name: "user", displayName: "User", isSystem: true, permissions: [] },
    { name: "admin", displayName: "Admin", isSystem: true, permissions: DEFAULT_ADMIN_PERMISSIONS.map((k) => id[k]) },
    { name: "super_admin", displayName: "Super Admin", isSystem: true, permissions: ALL_PERMISSIONS.map((k) => id[k]) },
  ]);
};

export const createUser = async ({ User, UserPreference }, name, extra = {}) => {
  const user = await User.create({
    firstName: "Test", lastName: name, username: `t_${name}`, email: `${name}@example.com`, password: PASSWORD,
    dateOfBirth: new Date("1995-01-01"), gender: "other", ...extra,
  });
  await UserPreference.create({ user: user._id, consent: { termsAcceptedAt: new Date(), privacyAcceptedAt: new Date() } });
  return user;
};

// a browser-like client that keeps the login cookies
export const loginAgent = async (app, user, password = PASSWORD) => {
  const agent = supertest.agent(app);
  const res = await agent.post("/api/auth/login").send({ identifier: user.username, password });
  if (res.status !== 200) throw new Error(`Test login failed for ${user.username}: ${res.status}`);
  return agent;
};