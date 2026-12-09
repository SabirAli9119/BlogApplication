// Checks what the admin screens rely on and prints what the endpoints really answer.
// Usage (backend running, after npm run seed:demo), with your admin login in two variables:
//   $env:DEMO_ADMIN_IDENTIFIER = "your-admin-username"
//   $env:DEMO_ADMIN_PASSWORD = "your-admin-password"
//   npm run check:admin-ui
import { BASE, Client, findList, idOf, item, keys, outline, why } from "./demoClient.js";

if (process.env.NODE_ENV === "production") {
  console.error("❌ Never run this against production.");
  process.exit(1);
}

const PASSWORD = process.env.DEMO_PASSWORD || "DemoPass#2026";
const ADMIN_ID = process.env.DEMO_ADMIN_IDENTIFIER;
const ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD;
const DEMO_USER = "demo_mia";
const REASON = "Admin screens check";

if (!ADMIN_ID || !ADMIN_PASSWORD) {
  console.error("❌ Set DEMO_ADMIN_IDENTIFIER and DEMO_ADMIN_PASSWORD first (your admin login).");
  process.exit(1);
}

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// the server's message plus each field message, e.g. "Validation failed Invalid option: expected one of 'a'|'b'"
const messageText = (error) =>
  [error.message, ...(Array.isArray(error.details) ? error.details.map((entry) => entry?.message) : [])]
    .filter(Boolean)
    .join(" ");

// 'spam' | 'abuse'  →  ["spam", "abuse"]
const choicesIn = (text) =>
  [...new Set([...String(text).matchAll(/["']([A-Za-z0-9_:-]{2,30})["']/g)].map((match) => match[1]))].filter(
    (word) => word !== "__x__"
  );

const check = async (label, fn) => {
  try {
    const detail = await fn();
    console.log(`✅ ${label}${detail ? `\n     ${detail}` : ""}`);
  } catch (error) {
    console.log(`❌ ${label}\n     ${why(error)}`);
  }
};

function describeList(response) {
  const { items, where } = findList(response.data);
  const meta = response.meta ? ` · meta: ${keys(response.meta)}` : "";
  return `items at ${where} (${items.length}) · first: ${items[0] ? outline(items[0]) : "(none)"}${meta}`;
}

async function login(identifier, password) {
  const client = new Client(identifier);
  await client.call("POST", "/auth/login", { body: { identifier, password } });
  return client;
}

// kind, label, path, whether to also print the raw values
const READS = [
  ["one", "This admin's permissions: GET /admin/me/permissions", "/admin/me/permissions", true],
  ["one", "Platform totals: GET /admin/dashboard", "/admin/dashboard"],
  ["one", "Platform analytics: GET /admin/analytics", "/admin/analytics?range=30d"],
  ["list", "Users: GET /admin/users", "/admin/users?limit=3"],
  ["list", "Posts: GET /admin/blogs", "/admin/blogs?limit=3"],
  ["list", "Categories: GET /admin/categories", "/admin/categories"],
  ["list", "Reports: GET /admin/reports", "/admin/reports?limit=3"],
  ["list", "Roles: GET /admin/roles", "/admin/roles"],
  ["list", "Permission catalogue: GET /admin/permissions", "/admin/permissions"],
  ["one", "Activity summary: GET /admin/activity-logs/summary", "/admin/activity-logs/summary?range=30d"],
  ["list", "Activity log: GET /admin/activity-logs", "/admin/activity-logs?limit=3"],
  ["list", "Login history: GET /admin/login-history", "/admin/login-history?limit=3"],
  ["list", "Audit log: GET /admin/audit-logs", "/admin/audit-logs?limit=3"],
  ["list", "Locations: GET /admin/locations", "/admin/locations?limit=3"],
];

const FILTERS = [
  "/admin/users?q=demo&limit=2",
  "/admin/users?status=active&limit=2",
  "/admin/users?role=user&limit=2",
  "/admin/users?verified=true&limit=2",
  "/admin/users?deleted=true&limit=2",
  "/admin/blogs?q=calm&limit=2",
  "/admin/blogs?status=published&limit=2",
  "/admin/blogs?featured=true&limit=2",
  "/admin/blogs?deleted=true&limit=2",
  "/admin/reports?status=open&limit=2",
  "/admin/reports?targetType=blog&limit=2",
  "/admin/activity-logs?result=failure&limit=2",
  "/admin/login-history?suspicious=true&limit=2",
  "/admin/login-history?success=false&limit=2",
  "/admin/audit-logs?limit=2&from=2026-01-01",
];

async function main() {
  console.log(`\nAdmin screens check for ${BASE}\n`);

  let admin;
  try {
    admin = await login(ADMIN_ID, ADMIN_PASSWORD);
  } catch (error) {
    console.error(`❌ Could not log in as ${ADMIN_ID}: ${error.message}`);
    process.exit(1);
  }

  for (const [kind, label, path, values] of READS) {
    await check(label, async () => {
      const response = await admin.call("GET", path);
      const base = kind === "list" ? describeList(response) : outline(response.data);
      return values ? `${base}\n     values: ${JSON.stringify(response.data)}` : base;
    });
  }

  await check("Filters the lists accept", async () => {
    const lines = [];
    for (const path of FILTERS) {
      try {
        const response = await admin.call("GET", path);
        lines.push(`${path} → ok (${findList(response.data).items.length})`);
      } catch (error) {
        lines.push(`${path} → ${why(error)}`);
      }
    }
    if (lines.some((line) => !line.includes("→ ok"))) throw new Error(lines.join("\n     "));
    return lines.join("\n     ");
  });

  let miaId = null;
  await check("One user: GET /admin/users/:id", async () => {
    const found = findList((await admin.call("GET", `/admin/users?q=${DEMO_USER}&limit=1`)).data).items[0];
    miaId = idOf(found);
    if (!miaId) throw new Error(`${DEMO_USER} was not found. Run npm run seed:demo.`);
    const detail = item(await admin.call("GET", `/admin/users/${miaId}`), "user");
    return outline(detail);
  });

  if (miaId) {
    await check("How long must a reason be? (POST /admin/users/:id/revoke-sessions)", async () => {
      const tried = [];
      for (const reason of ["x", "ok", "test", "testing", "testing the admin screens"]) {
        try {
          await admin.call("POST", `/admin/users/${miaId}/revoke-sessions`, { body: { reason } });
          tried.push(`"${reason}" (${reason.length} characters): accepted`);
          return tried.join("\n     ");
        } catch (error) {
          tried.push(`"${reason}" (${reason.length}): ${why(error)}`);
        }
      }
      throw new Error(tried.join("\n     "));
    });

    await check("Suspend, then reactivate: PATCH /admin/users/:id/status", async () => {
      const until = new Date(Date.now() + 60 * 60_000).toISOString();
      await admin.call("PATCH", `/admin/users/${miaId}/status`, { body: { status: "suspended", reason: REASON, until } });
      const during = item(await admin.call("GET", `/admin/users/${miaId}`), "user");
      await admin.call("PATCH", `/admin/users/${miaId}/status`, { body: { status: "active", reason: REASON } });
      const found = ["suspendedUntil", "suspension", "until"]
        .filter((name) => during?.[name] !== undefined)
        .map((name) => `${name}=${JSON.stringify(during[name])}`);
      return `suspended with an end time, then reactivated · while suspended: status=${JSON.stringify(during?.status)}, ${found.join(", ") || "no end-time field found"}`;
    });

    await check("Verify toggle: PATCH /admin/users/:id/verify", async () => {
      const before = item(await admin.call("GET", `/admin/users/${miaId}`), "user");
      const field = ["isVerified", "emailVerified", "verified"].find((name) => before?.[name] !== undefined);
      const current = Boolean(before?.[field]);
      await admin.call("PATCH", `/admin/users/${miaId}/verify`, { body: { verified: !current, reason: REASON } });
      await admin.call("PATCH", `/admin/users/${miaId}/verify`, { body: { verified: current, reason: REASON } });
      return `toggled and restored · the field is called "${field ?? "(not found)"}"`;
    });

    await check("Restrictions: PUT /admin/users/:id/restrictions", async () => {
      const user = item(await admin.call("GET", `/admin/users/${miaId}`), "user");
      if (!isObject(user?.restrictions)) throw new Error(`the user has no "restrictions" object. Fields: ${keys(user)}`);
      await admin.call("PUT", `/admin/users/${miaId}/restrictions`, { body: { restrictions: user.restrictions, reason: REASON } });
      return `accepted the current values back · they look like: ${JSON.stringify(user.restrictions)}`;
    });
  }

  await check("Feature a post: PATCH /admin/blogs/:id/feature", async () => {
    const post = findList((await admin.call("GET", "/admin/blogs?status=published&limit=1")).data).items[0];
    if (!post) throw new Error("no published post found");
    const id = idOf(post);
    const was = Boolean(post.isFeatured ?? post.featured);
    await admin.call("PATCH", `/admin/blogs/${id}/feature`, { body: { featured: !was, reason: REASON } });
    await admin.call("PATCH", `/admin/blogs/${id}/feature`, { body: { featured: was, reason: REASON } });
    return `toggled and restored · fields that look like status or moderation: ${["status", "moderationLocked", "deletedAt", "isFeatured", "featured"].filter((name) => post[name] !== undefined).join(", ")}`;
  });

  await check("Categories: create, edit, delete", async () => {
    const lines = [];
    let created;
    try {
      created = await admin.call("POST", "/admin/categories", { body: { name: "Admin check category", description: "Temporary" } });
      lines.push("creating without a reason: accepted");
    } catch (error) {
      lines.push(`creating without a reason: ${why(error)}`);
      created = await admin.call("POST", "/admin/categories", {
        body: { name: "Admin check category", description: "Temporary", reason: REASON },
      });
      lines.push("creating with a reason: accepted");
    }
    const id = idOf(item(created, "category"));
    if (!id) throw new Error(`no id in the answer: ${outline(created.data)}`);
    try {
      await admin.call("PUT", `/admin/categories/${id}`, { body: { name: "Admin check category 2", description: "Temporary", reason: REASON } });
      lines.push("editing: accepted");
    } catch (error) {
      lines.push(`editing: ${why(error)}`);
    }
    try {
      await admin.call("DELETE", `/admin/categories/${id}`, { body: { reason: REASON } });
      lines.push("deleting: accepted");
    } catch (error) {
      lines.push(`deleting: ${why(error)}`);
    }
    return lines.join("\n     ");
  });

  await check("Reports: file one, then probe the choices", async () => {
    const noah = await login("demo_noah", PASSWORD);
    const post = findList((await admin.call("GET", "/admin/blogs?status=published&limit=1")).data).items[0];
    const targetId = idOf(post);

    let reasons = [];
    try {
      await noah.call("POST", "/reports", { body: { targetType: "blog", targetId, reason: "__x__" } });
    } catch (error) {
      reasons = choicesIn(messageText(error));
    }
    if (reasons.length === 0) throw new Error("could not learn the allowed report reasons");
    await noah.call("POST", "/reports", { body: { targetType: "blog", targetId, reason: reasons[0], details: REASON } });

    const report = findList((await admin.call("GET", "/admin/reports?limit=5")).data).items[0];
    const reportId = idOf(report);
    const lines = [`report reasons: ${reasons.join(", ")}`, `a report looks like: ${outline(report)}`];

    let statusChoices = [];
    for (const [label, body] of [
      ["status", { status: "__x__" }],
      ["action", { status: "__x__", action: "__x__" }],
    ]) {
      try {
        await admin.call("PATCH", `/admin/reports/${reportId}`, { body });
        lines.push(`${label}: the server accepted any text`);
      } catch (error) {
        const choices = choicesIn(messageText(error));
        if (label === "status") statusChoices = choices;
        lines.push(`${label} choices: ${choices.join(", ") || messageText(error)}`);
      }
    }

    try {
      await admin.call("PATCH", `/admin/reports/${reportId}/appeal`, { body: { decision: "__x__", response: REASON } });
    } catch (error) {
      lines.push(`appeal: ${messageText(error)}`);
    }

    const resolveWith = statusChoices.find((c) => /dismiss/i.test(c)) ?? statusChoices.find((c) => /resolv|clos/i.test(c));
    if (resolveWith) {
      try {
        await admin.call("PATCH", `/admin/reports/${reportId}`, { body: { status: resolveWith, note: REASON, reason: REASON } });
        lines.push(`closing it with status "${resolveWith}" and just a note: accepted`);
      } catch (error) {
        lines.push(`closing it with just a note: ${messageText(error)}`);
      }
    }
    return lines.join("\n     ");
  });

  await check("Roles: one role in detail", async () => {
    const roles = findList((await admin.call("GET", "/admin/roles")).data).items;
    return `${roles.length} roles · first: ${JSON.stringify(roles[0])}`;
  });

  await check("Audit log: one entry in detail", async () => {
    const first = findList((await admin.call("GET", "/admin/audit-logs?limit=1")).data).items[0];
    if (!first) throw new Error("the audit log is empty");
    return outline(item(await admin.call("GET", `/admin/audit-logs/${idOf(first)}`), "entry", "log", "auditLog"));
  });

  await check("Announcement: POST /admin/announcements", async () => {
    const lines = [];
    try {
      await admin.call("POST", "/admin/announcements", { body: { message: REASON, audience: "__x__" } });
    } catch (error) {
      lines.push(`audience choices: ${choicesIn(messageText(error)).join(", ") || messageText(error)}`);
    }
    const response = await admin.call("POST", "/admin/announcements", {
      body: { message: "Admin screens check (you can ignore this)", audience: "admins" },
    });
    lines.push(`sent to admins · answer: ${outline(response.data)}`);
    return lines.join("\n     ");
  });

  console.log("\nNot tested here on purpose: changing roles, deleting posts or accounts, and location history (it needs a reason and notifies the person).");
  console.log("Paste this whole report to Claude.\n");
}

main().catch((error) => {
  console.error(`\n❌ ${error.message}`);
  if (/fetch failed/i.test(error.message)) console.error("   Is the backend running? Start it with:  npm run dev");
});