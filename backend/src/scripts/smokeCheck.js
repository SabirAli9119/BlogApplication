// Usage: npm run smoke -- https://your-api.example.com [--docs]
const baseArg = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!baseArg) {
  console.error("Usage: npm run smoke -- https://your-api.example.com [--docs]");
  process.exit(1);
}
const base = baseArg.replace(/\/+$/, "");
const expectDocs = process.argv.includes("--docs");
const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)/.test(base);

let passed = 0;
let failed = 0;
const ok = (condition, message) => {
  if (!condition) throw new Error(message);
};
const check = async (label, fn) => {
  try {
    await fn();
    passed += 1;
    console.log(`✅ ${label}`);
  } catch (err) {
    failed += 1;
    console.log(`❌ ${label}: ${err.message}`);
  }
};

const call = async (path, { method = "GET", headers = {}, body } = {}) => {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { ...(body ? { "content-type": "application/json" } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* not JSON */
  }
  return { res, json };
};

console.log(`\nSmoke test: ${base}\n`);

await check("uses https (required outside local development)", () =>
  ok(base.startsWith("https://") || isLocal, "use an https:// address"));

await check("health: server up and database connected", async () => {
  const { res, json } = await call("/api/health");
  ok(res.status === 200, `status ${res.status}`);
  ok(json?.database === "connected", `database is "${json?.database}"`);
});

await check("security headers present, x-powered-by hidden", async () => {
  const { res } = await call("/api/health");
  ok(res.headers.get("x-content-type-options") === "nosniff", "missing x-content-type-options");
  ok(res.headers.get("x-powered-by") === null, "x-powered-by is exposed");
});

await check("unknown route gives a JSON 404", async () => {
  const { res, json } = await call("/api/this-route-does-not-exist");
  ok(res.status === 404 && json?.success === false, `status ${res.status}`);
});

await check("public posts list works", async () => {
  const { res, json } = await call("/api/blogs?limit=1");
  ok(res.status === 200 && json?.success === true, `status ${res.status}`);
});

await check("categories list works", async () => {
  const { res, json } = await call("/api/categories");
  ok(res.status === 200 && json?.success === true, `status ${res.status}`);
});

await check("protected route refuses anonymous visitors (401)", async () => {
  const { res } = await call("/api/auth/me");
  ok(res.status === 401, `status ${res.status}`);
});

await check("bad login input gives 422, not a crash", async () => {
  const { res } = await call("/api/auth/login", { method: "POST", body: {} });
  ok(res.status === 422, `status ${res.status}`);
});

await check("a write from another website is refused (cross-site protection)", async () => {
  const { res, json } = await call("/api/auth/login", {
    method: "POST",
    headers: { origin: "https://evil.example" },
    body: { identifier: "x", password: "y" },
  });
  ok(res.status === 403, `status ${res.status}`);
  ok(json?.code === "ORIGIN_NOT_ALLOWED", `code ${json?.code}`);
});

await check("a read from another website is refused (CORS)", async () => {
  const { res } = await call("/api/health", { headers: { origin: "https://evil.example" } });
  ok(res.status === 403, `status ${res.status}`);
});

if (expectDocs) {
  await check("API docs are reachable", async () => {
    const { res, json } = await call("/api/docs/openapi.json");
    ok(res.status === 200 && typeof json?.openapi === "string", `status ${res.status}`);
  });
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);