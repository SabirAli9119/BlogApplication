import { describe, test, expect, beforeAll, afterAll } from "@jest/globals";
import supertest from "supertest";
import { startTestApp, stopTestApp, seedAccessControl, createUser, loginAgent, PASSWORD } from "./helpers/setup.js";

let ctx, users, agents;
const reason = { reason: "Testing the admin tools" };

beforeAll(async () => {
  ctx = await startTestApp();
  await seedAccessControl(ctx.models);
  users = {
    sa: await createUser(ctx.models, "sa", { role: "super_admin" }),
    ad: await createUser(ctx.models, "ad", { role: "admin" }),
    u1: await createUser(ctx.models, "u1"),
    u2: await createUser(ctx.models, "u2"),
    u3: await createUser(ctx.models, "u3"),
  };
  agents = {};
  for (const [key, user] of Object.entries(users)) agents[key] = await loginAgent(ctx.app, user);
});
afterAll(async () => {
  await stopTestApp(ctx);
});

const status = (agent, user, body) => agent.patch(`/api/admin/users/${user._id}/status`).send(body);

describe("access control", () => {
  test("visitors get 401 and regular users get 403", async () => {
    expect((await supertest(ctx.app).get("/api/admin/users")).status).toBe(401);
    expect((await agents.u1.get("/api/admin/users")).status).toBe(403);
    expect((await agents.u1.get("/api/admin/dashboard")).status).toBe(403);
  });

  test("an admin can list users, and rows never contain passwords", async () => {
    const res = await agents.ad.get("/api/admin/users");
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(5);
    expect(JSON.stringify(res.body)).not.toMatch(/password|dateOfBirth/);
  });
});

describe("account actions", () => {
  test("a reason is always required", async () => {
    expect((await status(agents.ad, users.u1, { status: "suspended" })).status).toBe(422);
  });

  test("an admin cannot ban (that needs users:ban)", async () => {
    const res = await status(agents.ad, users.u1, { status: "banned", ...reason });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("PERMISSION_DENIED");
  });

  test("a suspension signs the user out, is audited and notifies them", async () => {
    expect((await agents.u1.get("/api/auth/me")).status).toBe(200);
    const res = await status(agents.ad, users.u1, { status: "suspended", reason: "Repeated spam" });
    expect(res.status).toBe(200);
    expect((await agents.u1.get("/api/auth/me")).status).toBe(401);

    const login = await supertest(ctx.app).post("/api/auth/login").send({ identifier: users.u1.username, password: PASSWORD });
    expect(login.body.code).toBe("ACCOUNT_SUSPENDED");

    const entry = await ctx.models.AdminAuditLog.findOne({ action: "user.suspend", targetUser: users.u1._id });
    expect(String(entry.admin)).toBe(String(users.ad._id));
    expect(entry.reason).toBe("Repeated spam");
    expect(entry.previousValue.status).toBe("active");
    expect(entry.newValue.status).toBe("suspended");
    expect(await ctx.models.Notification.countDocuments({ recipient: users.u1._id, type: "moderation" })).toBe(1);
  });

  test("nobody can act on their own account, or on someone with the same or a higher role", async () => {
    expect((await status(agents.sa, users.sa, { status: "suspended", ...reason })).status).toBe(400);
    const res = await status(agents.ad, users.sa, { status: "suspended", ...reason });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("ROLE_RANK");
  });

  test("a super admin can ban, and a banned user cannot log in", async () => {
    expect((await status(agents.sa, users.u2, { status: "banned", ...reason })).status).toBe(200);
    expect((await agents.u2.get("/api/auth/me")).status).toBe(401);
    const login = await supertest(ctx.app).post("/api/auth/login").send({ identifier: users.u2.username, password: PASSWORD });
    expect(login.body.code).toBe("ACCOUNT_BANNED");
  });

  test("an account can be reactivated and the action is audited", async () => {
    const res = await status(agents.sa, users.u1, { status: "active", reason: "Appeal accepted" });
    expect(res.status).toBe(200);
    expect(await ctx.models.AdminAuditLog.countDocuments({ action: "user.reactivate", targetUser: users.u1._id })).toBe(1);
  });
});

describe("roles", () => {
  test("a promotion works at once with the same login, and so does a demotion", async () => {
    expect((await agents.u3.get("/api/admin/dashboard")).status).toBe(403);
    const up = await agents.sa.patch(`/api/admin/users/${users.u3._id}/role`).send({ role: "admin", ...reason });
    expect(up.status).toBe(200);
    expect((await agents.u3.get("/api/admin/dashboard")).status).toBe(200);
    await agents.sa.patch(`/api/admin/users/${users.u3._id}/role`).send({ role: "user", ...reason });
    expect((await agents.u3.get("/api/admin/dashboard")).status).toBe(403);
  });

  test("super_admin cannot be granted through the API", async () => {
    expect((await agents.sa.patch(`/api/admin/users/${users.u3._id}/role`).send({ role: "super_admin", ...reason })).status).toBe(422);
  });
});

describe("the audit log", () => {
  test("is readable by those with audit:view, and nobody else", async () => {
    const res = await agents.sa.get("/api/admin/audit-logs?action=user.");
    expect(res.status).toBe(200);
    expect(res.body.data.some((e) => e.action === "user.suspend")).toBe(true);
    expect((await agents.ad.get("/api/admin/audit-logs")).status).toBe(403);
  });

  test("can't be changed or deleted, not even from code", async () => {
    const { AdminAuditLog } = ctx.models;
    await expect(AdminAuditLog.updateOne({}, { reason: "tampered" })).rejects.toThrow(/immutable/);
    await expect(AdminAuditLog.deleteMany({})).rejects.toThrow(/immutable/);
  });

  test("there is no route that edits or deletes an entry", async () => {
    const entry = await ctx.models.AdminAuditLog.findOne();
    expect((await agents.sa.delete(`/api/admin/audit-logs/${entry._id}`).send(reason)).status).toBe(404);
    expect((await agents.sa.put(`/api/admin/audit-logs/${entry._id}`).send(reason)).status).toBe(404);
  });
});