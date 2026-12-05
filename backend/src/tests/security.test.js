
import { describe, test, expect, beforeAll, afterAll } from "@jest/globals";
import supertest from "supertest";
import { startTestApp, stopTestApp } from "./helpers/setup.js";
import { assertProductionConfig } from "../config/productionChecks.js";

let ctx;

beforeAll(async () => {
  ctx = await startTestApp();
});

afterAll(async () => {
  await stopTestApp(ctx);
});

describe("cross-site protection", () => {
  const login = (origin) => {
    const req = supertest(ctx.app).post("/api/auth/login");
    if (origin) req.set("Origin", origin);
    return req.send({ identifier: "nobody", password: "wrong" });
  };

  test("a write from another website is refused with a clear code", async () => {
    const res = await login("https://evil.example");
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("ORIGIN_NOT_ALLOWED");
  });

  test("the real frontend is allowed through", async () => {
    expect((await login("http://localhost:5173")).status).toBe(401);
  });

  test("the API's own address is allowed too (the interactive docs page)", async () => {
    expect((await login("http://localhost:5000")).status).toBe(401);
  });

  test("requests without an Origin (curl, servers) are not blocked", async () => {
    expect((await login()).status).toBe(401);
  });

  test("CORS also refuses reads from other websites", async () => {
    expect(
      (await supertest(ctx.app)
        .get("/api/health")
        .set("Origin", "https://evil.example")).status
    ).toBe(403);
  });
});

describe("hostile input", () => {
  test("MongoDB operators in a login are stripped and rejected, not executed", async () => {
    const res = await supertest(ctx.app)
      .post("/api/auth/login")
      .send({ identifier: { $gt: "" }, password: "x" });

    expect(res.status).toBe(422);
  });

  test("a __proto__ key can't pollute anything", async () => {
    const res = await supertest(ctx.app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"__proto__":{"polluted":true},"identifier":"x","password":"y"}');

    expect([401, 422]).toContain(res.status);
    expect({}.polluted).toBeUndefined();
  });

  test("repeated query parameters are rejected instead of crashing", async () => {
    expect(
      (await supertest(ctx.app).get("/api/blogs?page=1&page=2")).status
    ).toBe(422);
  });

  test("a malformed JSON body gets a clean 400", async () => {
    const res = await supertest(ctx.app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"identifier":');

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid JSON body");
  });
});

describe("headers", () => {
  test("hides the framework and sets safe headers", async () => {
    const res = await supertest(ctx.app).get("/api/health");

    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });
});

describe("production configuration check", () => {
  const good = {
    isProd: true,
    clientUrl: "https://blogify.example",
    serverUrl: "https://api.blogify.example",
    bcryptRounds: 12,
    requireEmailVerification: true,
    jwt: {
      accessSecret: "a".repeat(40),
      refreshSecret: "b".repeat(40),
    },
    cloudinary: {
      cloudName: "c",
      apiKey: "k",
      apiSecret: "s",
    },
    smtp: {
      host: "smtp.example.com",
    },
  };

  test("a safe production setup passes", () => {
    expect(() => assertProductionConfig(good)).not.toThrow();
  });

  test("outside production nothing is enforced", () => {
    expect(() =>
      assertProductionConfig({
        ...good,
        isProd: false,
        clientUrl: "http://localhost",
      })
    ).not.toThrow();
  });

  test("an unsafe production setup is refused, listing every problem", () => {
    const bad = {
      ...good,
      clientUrl: "http://blogify.example",
      jwt: {
        accessSecret: "short",
        refreshSecret: "short",
      },
      smtp: {},
      bcryptRounds: 4,
    };

    let message = "";

    try {
      assertProductionConfig(bad);
    } catch (err) {
      message = err.message;
    }

    for (const part of [
      /CLIENT_URL/,
      /JWT secrets/,
      /must be different/,
      /SMTP/,
      /BCRYPT_ROUNDS/,
    ]) {
      expect(message).toMatch(part);
    }
  });
});
