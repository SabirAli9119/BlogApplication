// Creates demo authors, posts, follows, likes and comments through the real API,
// then prints a compatibility report the frontend relies on.
// Usage (backend running, development only):   npm run seed:demo
import "dotenv/config";
import zlib from "node:zlib";

if (process.env.NODE_ENV === "production") {
  console.error("❌ Demo data must never be created in production.");
  process.exit(1);
}

const BASE = (process.env.DEMO_API_URL || `http://localhost:${process.env.PORT || 5000}/api`).replace(/\/+$/, "");
const PASSWORD = process.env.DEMO_PASSWORD || "DemoPass#2026";
const GENDER = process.env.DEMO_GENDER || "other";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const fail = (message) => {
  console.error(`\n❌ ${message}`);
  process.exit(1);
};

// ---------- a tiny valid PNG, so uploads work without any image files ----------
function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body));
  return Buffer.concat([length, body, crc]);
}

function makePng(width, height, [r, g, b]) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // colour type: RGB
  const row = Buffer.alloc(1 + width * 3);
  for (let x = 0; x < width; x += 1) {
    row[1 + x * 3] = r;
    row[2 + x * 3] = g;
    row[3 + x * 3] = b;
  }
  const pixels = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", zlib.deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const pngBlob = (width, height, color) => new Blob([makePng(width, height, color)], { type: "image/png" });

// ---------- a small API client that remembers cookies, like a browser ----------
class Client {
  constructor(label) {
    this.label = label;
    this.cookies = new Map();
    this.me = null;
  }

  async call(method, path, { body, form } = {}) {
    const headers = { Accept: "application/json" };
    if (this.cookies.size > 0) {
      headers.Cookie = [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
    }
    let payload;
    if (form) {
      payload = form;
    } else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }

    const response = await fetch(`${BASE}${path}`, { method, headers, body: payload });

    for (const line of response.headers.getSetCookie()) {
      const pair = line.split(";")[0];
      const index = pair.indexOf("=");
      const name = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      if (value) this.cookies.set(name, value);
      else this.cookies.delete(name);
    }

    const json = await response.json().catch(() => null);
    await sleep(120); // stay friendly to the rate limiter

    if (!response.ok) {
      const error = new Error(`${json?.message || response.statusText} (${method} ${path} → ${response.status})`);
      error.status = response.status;
      error.details = json?.details;
      throw error;
    }
    return json;
  }
}

// ---------- helpers for reading answers whose exact shape we are checking ----------
const idOf = (value) => value?._id ?? value?.id;

const item = (response, ...keys) => {
  const data = response?.data;
  for (const key of keys) if (data?.[key] && typeof data[key] === "object") return data[key];
  return data;
};

function findList(data) {
  if (Array.isArray(data)) return { items: data, where: "data" };
  for (const [key, value] of Object.entries(data ?? {})) {
    if (Array.isArray(value)) return { items: value, where: `data.${key}` };
  }
  return { items: [], where: "nothing" };
}

const keys = (value) => Object.keys(value ?? {}).join(", ");

// ---------- the demo content ----------
const AUTHORS = [
  {
    username: "demo_ava",
    firstName: "Ava",
    lastName: "Reed",
    headline: "Product designer who writes about calm software",
    bio: "I design apps for a living and write about the quiet details that make software feel kind.",
    color: [16, 185, 129],
  },
  {
    username: "demo_noah",
    firstName: "Noah",
    lastName: "Bright",
    headline: "Backend developer and weekend baker",
    bio: "I build APIs by day and sourdough by night. Mostly I write about habits and tools.",
    color: [59, 130, 246],
  },
  {
    username: "demo_mia",
    firstName: "Mia",
    lastName: "Lopez",
    headline: "Slow traveller, fast reader",
    bio: "Libraries, long walks and notebooks. I write about reading and about places worth slowing down for.",
    color: [236, 72, 153],
  },
];

const POSTS = [
  { title: "Why calm software wins in the long run", description: "Loud apps get opened. Calm apps get kept.", tags: ["design", "software"] },
  { title: "A beginner's guide to writing every day", description: "You don't need talent, you need a small, boring routine.", tags: ["writing", "habits"] },
  { title: "What I learned from shipping a side project", description: "Six months, three rewrites and one tiny launch.", tags: ["projects", "career"] },
  { title: "Designing for people who are in a hurry", description: "Most users are tired, distracted and late. Design for them.", tags: ["design", "ux"] },
  { title: "The quiet power of small habits", description: "Why ten minutes a day beats a heroic weekend.", tags: ["habits", "productivity"] },
  { title: "How to read more without feeling rushed", description: "A gentler approach to a growing pile of books.", tags: ["reading", "habits"] },
  { title: "Notes on building a backend you can trust", description: "Validation, logging and boring tests that save weekends.", tags: ["backend", "software"] },
  { title: "Remote work, one year later", description: "What stayed, what went, and what I would tell my past self.", tags: ["work", "remote"] },
  { title: "Cooking for one: five simple ideas", description: "Small portions, big flavour, almost no dishes.", tags: ["food", "home"] },
  { title: "Why I stopped chasing perfect", description: "Finished work teaches more than flawless plans.", tags: ["writing", "mindset"] },
  { title: "A walk through the city's old libraries", description: "Quiet rooms, creaky floors and the best seats in town.", tags: ["travel", "reading"] },
  { title: "Tools I'd keep if I had to start over", description: "A short list of software that earned its place.", tags: ["tools", "software"] },
];

const COMMENTS = [
  "This is exactly what I needed to read today. Thank you!",
  "Great points. The part about small steps really stuck with me.",
  "I tried this last week and it helped more than I expected.",
  "Lovely writing. Looking forward to the next one.",
];

const articleHtml = (title) => `
<h2>${title}</h2>
<p>Every good idea starts small. This demo article exists so you can see how a real story looks on the page: the headings, the spacing, the lists and the quotes all come from the same text you would write in the editor.</p>
<p>Good writing is mostly editing. Say the main point early, cut the sentences that do not help it, and read the result out loud. If you stumble while reading, your reader will stumble too.</p>
<h3>Three things worth remembering</h3>
<ul>
<li>Start with the reader, not with yourself.</li>
<li>Prefer short sentences and plain words.</li>
<li>Finish while you still have something left to say.</li>
</ul>
<blockquote>Clarity is a kindness you do for people you will never meet.</blockquote>
<p>Small habits add up. A few minutes every day beats a long session once a month, because the work stays fresh in your head and each visit is easy to begin.</p>
<p>Whatever you are working on, give it a little time today. Tomorrow you will be glad you did, and the day after that it will already feel like part of your routine.</p>
<p>That is all for now. Thanks for reading, and feel free to leave a comment below.</p>`;

// ---------- steps ----------
async function ensureAuthor(author) {
  const client = new Client(author.username);
  const form = new FormData();
  form.append(
    "data",
    JSON.stringify({
      firstName: author.firstName,
      lastName: author.lastName,
      username: author.username,
      email: `${author.username}@example.com`,
      dateOfBirth: "1995-06-15",
      gender: GENDER,
      password: PASSWORD,
      confirmPassword: PASSWORD,
      headline: author.headline,
      bio: author.bio,
      acceptTerms: true,
      acceptPrivacy: true,
    })
  );
  form.append("coverPicture", pngBlob(1200, 400, author.color), "cover.png");

  let registerProblem = null;
  try {
    await client.call("POST", "/auth/register", { form });
    console.log(`  created ${author.username}`);
  } catch (error) {
    if (![400, 409, 422].includes(error.status)) throw error;
    registerProblem = error.message;
    console.log(`  ${author.username}: registration not repeated (${error.message})`);
  }

  try {
    await client.call("POST", "/auth/login", { body: { identifier: author.username, password: PASSWORD } });
  } catch (error) {
    fail(
      `Could not log in as ${author.username}: ${error.message}` +
        (registerProblem ? `\n   Registration said: ${registerProblem}` : "") +
        "\n   If this mentions email verification, set REQUIRE_EMAIL_VERIFICATION=false in backend/.env and restart the server." +
        "\n   If registration complained about the gender value, run again with DEMO_GENDER set to an allowed value."
    );
  }

  const me = await client.call("GET", "/auth/me");
  client.me = item(me, "user");
  return client;
}

async function main() {
  console.log(`\nDemo data for ${BASE}\n`);

  const visitor = new Client("visitor");
  await visitor.call("GET", "/health");

  const categories = findList((await visitor.call("GET", "/categories")).data).items;
  if (categories.length === 0) fail("There are no categories yet. Run:  npm run seed:categories   then try again.");

  console.log("Authors");
  const clients = [];
  for (const author of AUTHORS) clients.push(await ensureAuthor(author));

  let skipped = 0;
  const tryCall = async (client, method, path, options) => {
    try {
      return await client.call(method, path, options);
    } catch {
      skipped += 1;
      return null;
    }
  };

  console.log("\nPosts");
  for (let a = 0; a < AUTHORS.length; a += 1) {
    const client = clients[a];
    const mine = POSTS.filter((_, index) => index % AUTHORS.length === a);
    const existing = (await client.call("GET", "/blogs/mine?limit=1")).meta?.total ?? 0;
    if (existing >= mine.length) {
      console.log(`  ${AUTHORS[a].username} already has ${existing} posts, skipping`);
      continue;
    }
    for (const [n, post] of mine.entries()) {
      const category = categories[(a + n) % categories.length];
      const created = await client.call("POST", "/blogs", {
        body: {
          title: post.title,
          description: post.description,
          content: articleHtml(post.title),
          categories: [idOf(category)],
          tags: post.tags,
        },
      });
      const id = idOf(item(created, "blog", "post"));

      const cover = new FormData();
      cover.append("coverImage", pngBlob(1200, 630, AUTHORS[a].color), "cover.png");
      await tryCall(client, "PUT", `/blogs/${id}/cover`, { form: cover });

      await client.call("PATCH", `/blogs/${id}/status`, { body: { status: "published" } });
      console.log(`  ✓ ${post.title}`);
    }
  }

  const published = findList((await visitor.call("GET", "/blogs?limit=20")).data).items;
  const demoPosts = published
    .filter((post) => AUTHORS.some((author) => author.username === post.author?.username))
    .map((post) => ({ id: idOf(post), slug: post.slug, author: post.author.username }));
  if (demoPosts.length === 0) console.log("\n⚠ Could not match posts to their authors; likes and comments are skipped.");

  console.log("\nFollows, likes, bookmarks and comments");
  for (let a = 0; a < AUTHORS.length; a += 1) {
    for (let b = 0; b < AUTHORS.length; b += 1) {
      if (a !== b) await tryCall(clients[a], "POST", `/users/${AUTHORS[b].username}/follow`);
    }
  }
  for (const [index, post] of demoPosts.entries()) {
    const owner = AUTHORS.findIndex((author) => author.username === post.author);
    for (let c = 0; c < clients.length; c += 1) {
      if (c !== owner && (index + c) % 2 === 0) await tryCall(clients[c], "POST", `/blogs/${post.id}/like`);
    }
  }
  for (const post of demoPosts.filter((p) => p.author !== AUTHORS[0].username).slice(0, 2)) {
    await tryCall(clients[0], "POST", `/bookmarks/${post.id}`);
  }
  for (const [index, post] of demoPosts.slice(0, 4).entries()) {
    const existing = findList((await visitor.call("GET", `/blogs/${post.id}/comments?limit=1`)).data).items;
    if (existing.length > 0) continue;
    const owner = AUTHORS.findIndex((author) => author.username === post.author);
    const commenter = clients[(owner + 1) % clients.length];
    const comment = await tryCall(commenter, "POST", `/blogs/${post.id}/comments`, {
      body: { content: COMMENTS[index % COMMENTS.length] },
    });
    const parentId = idOf(item(comment, "comment"));
    if (parentId) {
      await tryCall(clients[owner], "POST", `/blogs/${post.id}/comments`, {
        body: { content: "Thank you for reading, I'm glad it helped!", parentId },
      });
    }
  }

  if (process.env.DEMO_ADMIN_IDENTIFIER && process.env.DEMO_ADMIN_PASSWORD) {
    const admin = new Client("admin");
    await admin.call("POST", "/auth/login", {
      body: { identifier: process.env.DEMO_ADMIN_IDENTIFIER, password: process.env.DEMO_ADMIN_PASSWORD },
    });
    for (const post of demoPosts.slice(0, 3)) {
      await tryCall(admin, "PATCH", `/admin/blogs/${post.id}/feature`, { body: { featured: true, reason: "Demo content" } });
    }
    console.log("  three posts marked as featured");
  } else {
    console.log("  tip: set DEMO_ADMIN_IDENTIFIER and DEMO_ADMIN_PASSWORD to also feature three posts");
  }
  if (skipped > 0) console.log(`  (${skipped} optional actions were skipped, usually because they already existed)`);

  // ---------- compatibility report ----------
  console.log("\nCompatibility report: what the frontend relies on\n");
  const check = async (label, fn) => {
    try {
      const detail = await fn();
      console.log(`✅ ${label}${detail ? `\n     ${detail}` : ""}`);
    } catch (error) {
      console.log(`❌ ${label}\n     ${error.message}`);
    }
  };

  const viewer = clients[1];
  const firstPost = demoPosts[0];
  let sample = null;

  await check("Post list: GET /blogs", async () => {
    const response = await visitor.call("GET", "/blogs?limit=3");
    const { items, where } = findList(response.data);
    if (items.length === 0) throw new Error("The list came back empty. Were the posts published?");
    [sample] = items;
    const missing = ["slug", "title"].filter((field) => !sample[field]);
    if (missing.length) throw new Error(`Posts are missing: ${missing.join(", ")}. Fields are: ${keys(sample)}`);
    return `items at ${where} · meta: ${keys(response.meta) || "none"} · post fields: ${keys(sample)}`;
  });

  await check("Posts include their author", async () => {
    if (!sample || typeof sample.author !== "object" || !sample.author?.username) {
      throw new Error(`author is not an object with a username. Got: ${JSON.stringify(sample?.author)}`);
    }
    return `author fields: ${keys(sample.author)}`;
  });

  await check("Filter by topic: ?category=", async () => {
    const category = categories[0];
    const count = async (value) =>
      findList((await visitor.call("GET", `/blogs?category=${encodeURIComponent(value)}&limit=5`)).data).items.length;
    const bySlug = await count(category.slug);
    if (bySlug > 0) return `works with the topic slug (${bySlug} posts)`;
    const byId = await count(idOf(category));
    if (byId > 0) throw new Error("works with the topic ID but not the slug. Tell Claude so the frontend can be switched.");
    throw new Error("returned nothing for either the slug or the ID");
  });

  await check("Filter by author: ?author=", async () => {
    const count = async (value) =>
      findList((await visitor.call("GET", `/blogs?author=${encodeURIComponent(value)}&limit=5`)).data).items.length;
    const byName = await count(AUTHORS[0].username);
    if (byName > 0) return `works with the username (${byName} posts)`;
    const byId = await count(idOf(sample?.author));
    if (byId > 0) throw new Error("works with the author ID but not the username. Tell Claude so the frontend can be switched.");
    throw new Error("returned nothing for either the username or the ID");
  });

  await check("Sorting: ?sort=latest and ?sort=popular", async () => {
    await visitor.call("GET", "/blogs?sort=latest&limit=1");
    await visitor.call("GET", "/blogs?sort=popular&limit=1");
    return "both accepted";
  });

  await check("Post page: GET /blogs/:slug (logged in)", async () => {
    if (!firstPost) throw new Error("no demo post to test");
    const blog = item(await viewer.call("GET", `/blogs/${firstPost.slug}`), "blog", "post");
    if (!blog?.content) throw new Error(`no content field. Fields are: ${keys(blog)}`);
    const flags = ["isLiked", "liked", "likedByMe", "hasLiked"].filter((flag) => flag in blog || flag in (blog.viewer ?? {}));
    return `fields: ${keys(blog)}${flags.length ? "" : "  ⚠ no 'liked' flag found, so hearts may not show as filled"}`;
  });

  await check("Profile: GET /users/:username (logged in)", async () => {
    const profile = item(await viewer.call("GET", `/users/${AUTHORS[0].username}`), "user", "profile");
    if (!profile?.username) throw new Error(`no username field. Fields are: ${keys(profile)}`);
    const follow = ["isFollowing", "followedByMe", "viewerIsFollowing"].filter((flag) => flag in profile || flag in (profile.viewer ?? {}));
    return `fields: ${keys(profile)}${follow.length ? "" : "  ⚠ no 'isFollowing' flag found, so the Follow button will be hidden"}`;
  });

  await check("Comments: GET /blogs/:id/comments", async () => {
    if (!firstPost) throw new Error("no demo post to test");
    const { items, where } = findList((await visitor.call("GET", `/blogs/${firstPost.id}/comments?limit=5`)).data);
    if (items.length === 0) throw new Error("no comments came back");
    return `items at ${where} · comment fields: ${keys(items[0])}`;
  });

  await check("Followers list: GET /users/:username/followers", async () => {
    const { items, where } = findList((await visitor.call("GET", `/users/${AUTHORS[0].username}/followers?limit=5`)).data);
    if (items.length === 0) throw new Error("no followers came back");
    return `items at ${where} · item fields: ${keys(items[0])}`;
  });

  await check("Home sections: trending, featured, recommended, topics", async () => {
    const counts = [];
    for (const [label, path, client] of [
      ["trending", "/blogs/trending?limit=5", visitor],
      ["featured", "/blogs/featured?limit=4", visitor],
      ["recommended", "/blogs/recommended?limit=4", viewer],
      ["popular topics", "/categories/popular", visitor],
    ]) {
      counts.push(`${label}: ${findList((await client.call("GET", path)).data).items.length}`);
    }
    return counts.join(" · ");
  });

  console.log("\nDemo logins (password for all three: " + PASSWORD + ")");
  for (const author of AUTHORS) console.log(`  ${author.username}`);
  console.log("\nPaste this report to Claude if any line shows ❌ or the pages look empty.\n");
}

main().catch((error) => {
  console.error(`\n❌ ${error.message}`);
  if (error.cause?.code === "ECONNREFUSED" || /fetch failed/i.test(error.message)) {
    console.error("   Is the backend running? Start it with:  npm run dev");
  }
  process.exit(1);
});