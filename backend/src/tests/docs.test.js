import { describe, test, expect, beforeAll } from "@jest/globals";
import fs from "fs";
import path from "path";
import { openApiSpec } from "../docs/openapi.js";

const METHODS = ["get", "post", "put", "patch", "delete"];

// :id and {id} both become {} so the two styles can be compared
const normalize = (p) =>
  p.replace(/:[A-Za-z0-9_]+/g, "{}").replace(/\{[^}]+\}/g, "{}").replace(/\/+$/, "") || "/";

// Where each router file is mounted (must match src/routes/index.js)
const MOUNTS = [
  ["auth.routes.js", "/auth"],
  ["user.routes.js", "/users"],
  ["security.routes.js", "/security"],
  ["notification.routes.js", "/notifications"],
  ["privacy.routes.js", "/privacy"],
  ["location.routes.js", "/location"],
  ["adminLocation.routes.js", "/admin/locations"],
  ["adminLogs.routes.js", "/admin"],
  ["adminAnnouncement.routes.js", "/admin"],
  ["admin.routes.js", "/admin"],
  ["report.routes.js", "/reports"],
  ["dashboard.routes.js", "/dashboard"],
  ["blog.routes.js", "/blogs"],
  ["blogDetail.routes.js", "/blogs"],
  ["comment.routes.js", "/comments"],
  ["bookmark.routes.js", "/bookmarks"],
  ["category.routes.js", "/categories"],
];

const routesOf = (router, prefix) =>
  router.stack
    .filter((layer) => layer.route)
    .flatMap((layer) =>
      [...new Set(layer.route.stack.map((l) => l.method).filter(Boolean))].map(
        (method) => `${method.toUpperCase()} ${normalize(prefix + layer.route.path)}`
      )
    );

const documented = () =>
  Object.entries(openApiSpec.paths).flatMap(([p, item]) =>
    METHODS.filter((m) => item[m]).map((m) => `${m.toUpperCase()} ${normalize(p)}`)
  );

let actual = [];

beforeAll(async () => {
  Object.assign(process.env, {
    NODE_ENV: "test",
    MONGO_URI: "mongodb://127.0.0.1:27017/unused_docs_test",
    JWT_ACCESS_SECRET: "a".repeat(40),
    JWT_REFRESH_SECRET: "b".repeat(40),
    SERVER_URL: "http://localhost:5000",
    CLIENT_URL: "http://localhost:5173",
  });
  const index = (await import("../routes/index.js")).default;
  actual = routesOf(index, "");
  for (const [file, prefix] of MOUNTS) {
    const router = (await import(`../routes/${file}`)).default;
    actual.push(...routesOf(router, prefix));
  }
});

describe("API documentation matches the code", () => {
  test("every real route is documented", () => {
    const docs = new Set(documented());
    expect(actual.filter((r) => !docs.has(r))).toEqual([]);
  });

  test("every documented route really exists", () => {
    const real = new Set(actual);
    expect(documented().filter((r) => !real.has(r))).toEqual([]);
  });

  test("no endpoint is documented twice", () => {
    const list = documented();
    expect(list.length).toBe(new Set(list).size);
  });

  test("the OpenAPI document has the basics", () => {
    expect(openApiSpec.openapi).toMatch(/^3\./);
    expect(openApiSpec.info.title).toBeTruthy();
    expect(openApiSpec.components.securitySchemes.cookieAuth).toBeTruthy();
    expect(actual.length).toBeGreaterThan(100);
  });

  test("every operation is complete", () => {
    const tagNames = new Set(openApiSpec.tags.map((t) => t.name));
    const problems = [];
    for (const [p, item] of Object.entries(openApiSpec.paths)) {
      for (const method of METHODS.filter((m) => item[m])) {
        const op = item[method];
        const id = `${method.toUpperCase()} ${p}`;
        if (!op.summary) problems.push(`${id}: no summary`);
        if (!op.tags?.length || !op.tags.every((t) => tagNames.has(t))) problems.push(`${id}: bad tag`);
        if (!Object.keys(op.responses || {}).length) problems.push(`${id}: no responses`);
        for (const [, name] of p.matchAll(/\{([^}]+)\}/g)) {
          if (!op.parameters.some((x) => x.in === "path" && x.name === name)) {
            problems.push(`${id}: path parameter ${name} not declared`);
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });
});

describe("project files stay complete", () => {
  test(".env.example lists every setting the app reads", () => {
    const code = fs.readFileSync(path.resolve("src/config/env.js"), "utf8");
    const used = [...new Set([...code.matchAll(/process\.env\.([A-Z0-9_]+)/g)].map((m) => m[1]))];
    const example = fs.readFileSync(path.resolve(".env.example"), "utf8");
    const listed = new Set(
      example.split(/\r?\n/).map((line) => line.match(/^([A-Z0-9_]+)=/)?.[1]).filter(Boolean)
    );
    expect(used.filter((name) => !listed.has(name))).toEqual([]);
  });

  test(".env.example only contains placeholder secrets", () => {
    const example = fs.readFileSync(path.resolve(".env.example"), "utf8");
    expect(example).toMatch(/^JWT_ACCESS_SECRET=change_me/m);
    expect(example).toMatch(/^JWT_REFRESH_SECRET=change_me/m);
    expect(example).not.toMatch(/mongodb\+srv:\/\/[^\s:]+:[^\s@]+@/);
  });

  test("the README documents every npm script", () => {
    const scripts = Object.keys(JSON.parse(fs.readFileSync("package.json", "utf8")).scripts);
    const readme = fs.readFileSync(path.resolve("..", "README.md"), "utf8");
    expect(scripts.filter((name) => !readme.includes(name))).toEqual([]);
  });
});