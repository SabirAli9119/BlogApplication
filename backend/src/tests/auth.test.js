import { describe, test, expect, beforeAll, afterAll } from "@jest/globals";
import supertest from "supertest";
import { startTestApp, stopTestApp, createUser, PASSWORD, PNG } from "./helpers/setup.js";

let ctx;
beforeAll(async () => {
  ctx = await startTestApp();
});
afterAll(async () => {
  await stopTestApp(ctx);
});

const payload = (overrides = {}) => ({
  firstName: "Ada", lastName: "Lovelace", username: "ada_l", email: "ada@example.com", dateOfBirth: "1990-12-10",
  gender: "female", password: PASSWORD, confirmPassword: PASSWORD, acceptTerms: true, acceptPrivacy: true, ...overrides,
});
const register = (data = payload(), withFile = true) => {
  const req = supertest(ctx.app).post("/api/auth/register").field("data", JSON.stringify(data));
  return withFile ? req.attach("coverPicture", PNG, { filename: "cover.png", contentType: "image/png" }) : req;
};
const cookiesOf = (res) => res.headers["set-cookie"] || [];

describe("username availability", () => {
  const check = (name) => supertest(ctx.app).get(`/api/auth/username-available?username=${name}`);

  test("a free name is available, a reserved or malformed one is not", async () => {
    expect((await check("fresh_name")).body.data.available).toBe(true);
    expect((await check("admin")).body.data.available).toBe(false);
    expect((await check("a!")).body.data.reason).toBe("invalid");
  });
});

describe("registration", () => {
  test("rejects a weak password, missing terms and a missing cover picture", async () => {
    expect((await register(payload({ password: "weak", confirmPassword: "weak" }))).status).toBe(422);
    expect((await register(payload({ acceptTerms: false }))).status).toBe(422);
    expect((await register(payload(), false)).status).toBe(422);
  });

  test("creates the account with a hashed password, a cover picture and preferences", async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(JSON.stringify(res.body)).not.toContain("password");

    const { User, UserPreference } = ctx.models;
    const user = await User.findOne({ username: "ada_l" }).select("+password");
    expect(user.password.startsWith("$2")).toBe(true);
    expect(user.coverPicture.url).toBeTruthy();
    expect(await UserPreference.countDocuments({ user: user._id })).toBe(1);
  });

  test("a taken username is refused", async () => {
    expect((await register(payload({ email: "other@example.com" }))).status).toBe(409);
  });
});

describe("login and sessions", () => {
  let user;
  beforeAll(async () => {
    user = await createUser(ctx.models, "bob");
  });
  const login = (agent, password = PASSWORD) => agent.post("/api/auth/login").send({ identifier: user.username, password });

  test("logs in with HTTP-only cookies and no tokens in the body", async () => {
    const res = await login(supertest(ctx.app));
    expect(res.status).toBe(200);
    expect(cookiesOf(res).some((c) => /accessToken=[^;]+;.*HttpOnly/i.test(c))).toBe(true);
    expect(cookiesOf(res).some((c) => /refreshToken=[^;]+;.*HttpOnly/i.test(c))).toBe(true);
    expect(res.body.data.user.password).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toMatch(/accessToken|refreshToken/);
  });

  test("a wrong password and an unknown user look the same", async () => {
    const wrong = await login(supertest(ctx.app), "Wrong!Pass1");
    const unknown = await supertest(ctx.app).post("/api/auth/login").send({ identifier: "nobody_here", password: "Wrong!Pass1" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  test("/me needs a login", async () => {
    const agent = supertest.agent(ctx.app);
    expect((await agent.get("/api/auth/me")).status).toBe(401);
    await login(agent);
    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.data.user.username).toBe(user.username);
  });

  test("refresh rotates the token, and reusing an old one closes the session", async () => {
    const agent = supertest.agent(ctx.app);
    const first = await login(agent);
    const oldRefresh = cookiesOf(first).find((c) => c.startsWith("refreshToken=")).split(";")[0];

    expect((await agent.post("/api/auth/refresh")).status).toBe(200);

    const reuse = await supertest(ctx.app).post("/api/auth/refresh").set("Cookie", oldRefresh);
    expect(reuse.status).toBe(401);
    expect(reuse.body.code).toBe("TOKEN_REUSE");
    expect((await agent.get("/api/auth/me")).status).toBe(401); // the stolen session is dead for everyone
  });

  test("five wrong passwords lock the account for a while", async () => {
    const victim = await createUser(ctx.models, "carl");
    const attempt = (password) => supertest(ctx.app).post("/api/auth/login").send({ identifier: victim.username, password });
    for (let i = 0; i < 5; i++) expect((await attempt("Wrong!Pass1")).status).toBe(401);
    expect((await attempt(PASSWORD)).status).toBe(429); // even the right password is refused now
  });
});

describe("password reset", () => {
  test("a one-time link sets a new password and signs everyone out", async () => {
    const user = await createUser(ctx.models, "reset");
    const agent = supertest.agent(ctx.app);
    await agent.post("/api/auth/login").send({ identifier: user.username, password: PASSWORD });

    const { generateOpaqueToken } = await import("../services/token.service.js");
    const { token, hash } = generateOpaqueToken(32);
    await ctx.models.PasswordResetToken.create({
      user: user._id, purpose: "password_reset", tokenHash: hash, expiresAt: new Date(Date.now() + 3600000),
    });

    const body = { token, password: "N3w!Passw0rd", confirmPassword: "N3w!Passw0rd" };
    expect((await supertest(ctx.app).post("/api/auth/reset-password").send(body)).status).toBe(200);
    expect((await supertest(ctx.app).post("/api/auth/reset-password").send(body)).status).toBe(400); // single use
    expect((await agent.get("/api/auth/me")).status).toBe(401);

    const old = await supertest(ctx.app).post("/api/auth/login").send({ identifier: user.username, password: PASSWORD });
    const fresh = await supertest(ctx.app).post("/api/auth/login").send({ identifier: user.username, password: "N3w!Passw0rd" });
    expect(old.status).toBe(401);
    expect(fresh.status).toBe(200);
  });

  test("forgot-password never reveals whether an account exists", async () => {
    const res = await supertest(ctx.app).post("/api/auth/forgot-password").send({ email: "nobody@example.com", dateOfBirth: "1990-01-01" });
    expect(res.status).toBe(200);
  });
});