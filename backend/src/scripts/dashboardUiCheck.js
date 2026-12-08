// Checks what the dashboard, library and notification bell rely on, and listens for live events.
// Usage (backend running, after npm run seed:demo):   npm run check:dashboard-ui
import { BASE, Client, findList, idOf, item, keys, sleep } from "./demoClient.js";

if (process.env.NODE_ENV === "production") {
  console.error("❌ Never run this against production.");
  process.exit(1);
}

const PASSWORD = process.env.DEMO_PASSWORD || "DemoPass#2026";
const AUTHOR = "demo_ava";
const OTHER = "demo_noah";

// A compact picture of a JSON answer: { totals: { views: number }, series: [30 × { date: date, views: number }] }
function outline(value, depth = 0) {
  if (Array.isArray(value)) return `[${value.length} × ${value.length ? outline(value[0], depth + 1) : "empty"}]`;
  if (value && typeof value === "object") {
    if (depth >= 3) return "{…}";
    return `{ ${Object.entries(value)
      .map(([key, inner]) => `${key}: ${outline(inner, depth + 1)}`)
      .join(", ")} }`;
  }
  if (value === null) return "null";
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value) ? "date" : typeof value;
}

const why = (error) =>
  `${error.message}${error.code ? ` [code: ${error.code}]` : ""}${error.details ? ` details: ${JSON.stringify(error.details)}` : ""}`;

const check = async (label, fn) => {
  try {
    const detail = await fn();
    console.log(`✅ ${label}${detail ? `\n     ${detail}` : ""}`);
  } catch (error) {
    console.log(`❌ ${label}\n     ${why(error)}`);
  }
};

async function login(username) {
  const client = new Client(username);
  await client.call("POST", "/auth/login", { body: { identifier: username, password: PASSWORD } });
  return client;
}

async function main() {
  console.log(`\nDashboard check for ${BASE}\n`);

  let ava;
  let noah;
  try {
    ava = await login(AUTHOR);
    noah = await login(OTHER);
  } catch (error) {
    console.error(`❌ Could not log in the demo users: ${error.message}\n   Run  npm run seed:demo  first.`);
    process.exit(1);
  }

  let post = null; // one of demo_ava's published stories
  await check("Find one of demo_ava's published stories", async () => {
    const { items } = findList((await ava.call("GET", "/blogs/mine?status=published&limit=1")).data);
    if (items.length === 0) throw new Error("demo_ava has no published stories. Run npm run seed:demo.");
    post = { id: idOf(items[0]), slug: items[0].slug };
    return items[0].title;
  });

  await check("Overview: GET /dashboard/overview", async () => outline((await ava.call("GET", "/dashboard/overview")).data));

  await check("Analytics: GET /dashboard/analytics?range=7d, 30d, 90d", async () => {
    const results = [];
    let shape = "(30d failed)";
    for (const range of ["7d", "30d", "90d"]) {
      try {
        const response = await ava.call("GET", `/dashboard/analytics?range=${range}`);
        results.push(`${range}: ok`);
        if (range === "30d") shape = outline(response.data);
      } catch (error) {
        results.push(`${range}: ${why(error)}`);
      }
    }
    const text = `${results.join(" · ")}\n     shape (30d): ${shape}`;
    if (results.some((entry) => !entry.endsWith("ok"))) throw new Error(text);
    return text;
  });

  await check("One story's analytics: GET /dashboard/articles/:id/analytics", async () => {
    if (!post) throw new Error("skipped: no story found");
    return outline((await ava.call("GET", `/dashboard/articles/${post.id}/analytics?range=30d`)).data);
  });

  const otherStory = async () => {
    const { items } = findList((await noah.call("GET", "/blogs/mine?status=published&limit=1")).data);
    return items[0];
  };

  await check("Bookmarks: GET /bookmarks", async () => {
    let response = await ava.call("GET", "/bookmarks?limit=3");
    if (findList(response.data).items.length === 0) {
      await ava.call("POST", `/bookmarks/${idOf(await otherStory())}`);
      response = await ava.call("GET", "/bookmarks?limit=3");
    }
    const { items, where } = findList(response.data);
    if (items.length === 0) throw new Error("the list is still empty after bookmarking a story");
    return `items at ${where} · first item: ${outline(items[0])}\n     meta: ${keys(response.meta) || "none"}`;
  });

  await check("Reading history: GET /users/me/reading-history", async () => {
    const story = await otherStory();
    await ava.call("GET", `/blogs/${story.slug}`); // reading a story should add it to the history
    const response = await ava.call("GET", "/users/me/reading-history?limit=3");
    const { items, where } = findList(response.data);
    if (items.length === 0) throw new Error("opening a story did not add it to the reading history");
    return `items at ${where} · first item: ${outline(items[0])}\n     meta: ${keys(response.meta) || "none"}`;
  });

  await check("Live events: Socket.IO, then notifications and unread count", async () => {
    if (!post) throw new Error("skipped: no story found");

    let io;
    try {
      ({ io } = await import("socket.io-client"));
    } catch {
      throw new Error("socket.io-client is not installed in the backend. Run:  npm install --save-dev socket.io-client");
    }

    const cookie = [...ava.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
    const socket = io(new URL(BASE).origin, {
      transports: ["websocket"],
      reconnection: false,
      extraHeaders: { Cookie: cookie, Origin: process.env.CLIENT_URL || "http://localhost:5173" },
    });

    const events = [];
    socket.onAny((event, ...args) => events.push({ event, payload: args[0] }));

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("the socket did not connect within 5 seconds")), 5000);
      socket.on("connect", () => {
        clearTimeout(timer);
        resolve();
      });
      socket.on("connect_error", (error) => {
        clearTimeout(timer);
        reject(new Error(`connect_error: ${error.message}`));
      });
    });

    // two things that should notify demo_ava
    let commentId = null;
    try {
      const created = await noah.call("POST", `/blogs/${post.id}/comments`, { body: { content: "Live check comment" } });
      commentId = idOf(item(created, "comment"));
    } catch {
      /* keep going */
    }
    try {
      await noah.call("DELETE", `/users/${AUTHOR}/follow`);
    } catch {
      /* may not follow yet */
    }
    try {
      await noah.call("POST", `/users/${AUTHOR}/follow`);
    } catch {
      /* ignore */
    }

    await sleep(3000);
    socket.disconnect();
    if (commentId) {
      try {
        await noah.call("DELETE", `/comments/${commentId}`);
      } catch {
        /* ignore */
      }
    }

    // what the notification list and the unread count look like
    const list = await ava.call("GET", "/notifications?limit=5");
    const { items, where } = findList(list.data);
    const count = await ava.call("GET", "/notifications/unread-count");
    const lines = items.map(
      (entry) =>
        `${entry.type ?? "?"} → link: ${JSON.stringify(entry.link ?? entry.url ?? null)} · data: ${JSON.stringify(entry.data ?? entry.meta ?? null)}`
    );
    const report = [
      `list items at ${where} · first: ${items[0] ? outline(items[0]) : "(none yet)"}`,
      `unread-count answer: ${JSON.stringify(count.data)}`,
      ...lines,
    ].join("\n     ");

    if (events.length === 0) {
      throw new Error(
        `connected, but no live events arrived in 3 seconds (the notification settings may be switched off for comments and follows)\n     ${report}`
      );
    }
    return `${events.map(({ event, payload }) => `event "${event}" → ${outline(payload)}`).join("\n     ")}\n     ${report}`;
  });

  await check("Mark as read, mark all as read, delete one", async () => {
    const { items } = findList((await ava.call("GET", "/notifications?limit=5")).data);
    if (items.length === 0) throw new Error("there are no notifications to test with");
    const first = items[0];
    await ava.call("PATCH", `/notifications/${idOf(first)}/read`);
    await ava.call("POST", "/notifications/read-all", { body: {} });
    await ava.call("DELETE", `/notifications/${idOf(first)}`);
    const count = (await ava.call("GET", "/notifications/unread-count")).data;
    return `all three worked · unread count is now ${JSON.stringify(count)}`;
  });

  console.log("\nPaste this whole report to Claude.\n");
}

main().catch((error) => {
  console.error(`\n❌ ${error.message}`);
  if (/fetch failed/i.test(error.message)) console.error("   Is the backend running? Start it with:  npm run dev");
});