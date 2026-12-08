// Checks the endpoints the story editor uses and prints what they really answer.
// Usage (backend running, after npm run seed:demo):   npm run check:editor
import { BASE, Client, findList, idOf, item, keys, pngBlob, sleep } from "./demoClient.js";

if (process.env.NODE_ENV === "production") {
  console.error("❌ Never run this against production.");
  process.exit(1);
}

const PASSWORD = process.env.DEMO_PASSWORD || "DemoPass#2026";
const USERNAME = process.env.DEMO_CHECK_USER || "demo_ava";

const RICH_HTML = [
  "<h1>Heading one</h1>",
  "<h2>Heading two</h2>",
  "<h3>Heading three</h3>",
  '<p>A paragraph with <strong>bold</strong>, <em>italic</em>, <s>strike</s>, <u>underline</u>, <code>inline code</code> and <a href="https://example.com" target="_blank" rel="noopener noreferrer">a link</a>.</p>',
  "<blockquote><p>A quote</p></blockquote>",
  "<ul><li>One</li><li>Two</li></ul>",
  "<ol><li>First</li><li>Second</li></ol>",
  "<pre><code>const a = 1;</code></pre>",
  "<hr>",
].join("\n");

const TAGS_TO_TEST = ["h1", "h2", "h3", "strong", "em", "s", "u", "code", "pre", "blockquote", "ul", "ol", "li", "hr", "a"];

const LONG_DESCRIPTION = "A clear, friendly summary of the story, written for readers who are deciding whether to click.";

const LONG_HTML = [
  "<h2>A longer story</h2>",
  "<p>Every good idea starts small. This test story is long enough to look like a real article, with several paragraphs of ordinary text, so that any minimum-length rule on the server is satisfied.</p>",
  "<p>Good writing is mostly editing. Say the main point early, cut the sentences that do not help it, and read the result out loud. If you stumble while reading, your reader will stumble too.</p>",
  "<p>Small habits add up. A few minutes every day beats a long session once a month, because the work stays fresh in your head and each visit is easy to begin.</p>",
  "<p>Whatever you are working on, give it a little time today. Tomorrow you will be glad you did.</p>",
].join("\n");

const createdIds = [];

const why = (error) =>
  `${error.message}${error.code ? ` [code: ${error.code}]` : ""}${error.details ? `\n     details: ${JSON.stringify(error.details)}` : ""}`;

const check = async (label, fn) => {
  try {
    const detail = await fn();
    console.log(`✅ ${label}${detail ? `\n     ${detail}` : ""}`);
  } catch (error) {
    console.log(`❌ ${label}\n     ${why(error)}`);
  }
};

async function main() {
  console.log(`\nEditor check for ${BASE} (as ${USERNAME})\n`);

  const me = new Client(USERNAME);

  try {
    await me.call("POST", "/auth/login", {
      body: { identifier: USERNAME, password: PASSWORD },
    });
  } catch (error) {
    console.error(`❌ Could not log in as ${USERNAME}: ${error.message}\n   Run  npm run seed:demo  first.`);
    process.exit(1);
  }

  const categories = findList((await me.call("GET", "/categories")).data).items;
  const categoryId = idOf(categories[0]);

  // ---- small helpers; every save first reads the story's current update time ----
  const asBlog = (response) => item(response, "blog", "post");
  const edit = async (id) => asBlog(await me.call("GET", `/blogs/${id}/edit`));

  const createStory = async (body) => {
    const blog = asBlog(await me.call("POST", "/blogs", { body }));
    const id = idOf(blog);

    if (id) createdIds.push(id);

    return blog;
  };

  const save = async (id, body, { autosave = false } = {}) => {
    const expectedUpdatedAt = (await edit(id)).updatedAt;

    return asBlog(
      await me.call("PUT", `/blogs/${id}`, {
        body: {
          ...body,
          ...(expectedUpdatedAt ? { expectedUpdatedAt } : {}),
          ...(autosave ? { autosave: true } : {}),
        },
      })
    );
  };

  const setStatus = (id, status, scheduledFor) =>
    me.call("PATCH", `/blogs/${id}/status`, {
      body: scheduledFor ? { status, scheduledFor } : { status },
    });

  const addCover = (id) => {
    const form = new FormData();
    form.append("coverImage", pngBlob(1200, 630, [59, 130, 246]), "cover.png");

    return me.call("PUT", `/blogs/${id}/cover`, { form });
  };

  const makeReadyStory = async (title) => {
    const blog = await createStory({
      title,
      description: LONG_DESCRIPTION,
      content: LONG_HTML,
      categories: [categoryId],
      tags: ["alpha", "beta"],
    });

    const id = idOf(blog);

    await addCover(id);

    return id;
  };

  const inAnHour = () => new Date(Date.now() + 60 * 60_000).toISOString();

  // ---- creating ----
  await check("Create a draft with no text at all: POST /blogs {}", async () => {
    const blog = await createStory({});

    return `accepted · title stored as ${JSON.stringify(blog.title)} · status ${blog.status}`;
  });

  let id = null;

  await check("Create a draft with a title and text: POST /blogs", async () => {
    const blog = await createStory({
      title: "Editor check story",
      content: "<p>Hello</p>",
    });

    id = idOf(blog);

    if (!id) throw new Error(`no id in the answer. Fields: ${keys(blog)}`);

    return `status ${blog.status} · fields: ${keys(blog)}${blog.updatedAt ? "" : "  ⚠ no updatedAt, so edit-conflict detection cannot work"}`;
  });

  if (!id) {
    console.log("\nCannot continue without a draft. Paste the lines above to Claude.\n");
    return;
  }

  // ---- saving, one field at a time, so a rejection points at the culprit ----
  const FIELD_TESTS = [
    ["a title", { title: "Editor check story" }],
    ["a very short description (5 characters)", { description: "Short" }],
    ["a normal description (about 60 characters)", { description: "A friendly, one-sentence summary of the story for readers." }],
    ["an empty description", { description: "" }],
    ["simple text", { content: "<p>Just a paragraph.</p>" }],
    ["rich text: headings, lists, quote, code, link", { content: RICH_HTML }],
    ["one topic", { categories: [categoryId] }],
    ["messy tags (capitals, a #, a duplicate)", { tags: ["Alpha", "#beta", "alpha"] }],
    ["twelve tags", { tags: Array.from({ length: 12 }, (_, n) => `tag${n}`) }],
    ["two plain tags", { tags: ["alpha", "beta"] }],
  ];

  for (const [label, body] of FIELD_TESTS) {
    await check(`Autosave saves ${label}`, async () => {
      await save(id, body, { autosave: true });
      return "accepted";
    });
  }

  await check("Which HTML tags are kept or stripped when saving", async () => {
    await save(id, { content: RICH_HTML }, { autosave: true });

    const html = (await edit(id)).content ?? "";
    const kept = TAGS_TO_TEST.filter((tag) => new RegExp(`<${tag}[\\s>/]`, "i").test(html));
    const stripped = TAGS_TO_TEST.filter((tag) => !kept.includes(tag));
    const link = (html.match(/<a [^>]*>/i) ?? ["(no link kept)"])[0];

    return `kept: ${kept.join(", ")}\n     stripped: ${stripped.join(", ") || "nothing"}\n     link tag: ${link}`;
  });

  await check("Edit endpoint: GET /blogs/:id/edit", async () => {
    await save(id, { categories: [categoryId], tags: ["alpha", "beta"] }, { autosave: true });

    const blog = await edit(id);

    return `fields: ${keys(blog)}\n     a topic looks like: ${JSON.stringify(blog.categories?.[0])}\n     a tag looks like: ${JSON.stringify(blog.tags?.[0])}`;
  });

  // ---- conflicts: make a real change, then try to save with the time from before it ----
  await check("A stale save is refused: PUT with an old expectedUpdatedAt", async () => {
    const stale = (await edit(id)).updatedAt;

    await sleep(50);
    await save(id, { title: "Editor check story (changed)" });

    try {
      await me.call("PUT", `/blogs/${id}`, {
        body: {
          title: "Editor check story (stale)",
          expectedUpdatedAt: stale,
        },
      });
    } catch (error) {
      if (error.status === 409) return `409 as expected (code ${error.code ?? "none"})`;

      throw new Error(`refused with ${error.status}, not 409: ${why(error)}`);
    }

    throw new Error("The stale save was ACCEPTED, so edits in two tabs would silently overwrite each other");
  });

  // ---- images ----
  let imageUrl = null;

  await check("Inline image upload: POST /blogs/:id/images", async () => {
    const form = new FormData();
    form.append("image", pngBlob(800, 400, [16, 185, 129]), "inline.png");

    const { data } = await me.call("POST", `/blogs/${id}/images`, { form });

    imageUrl = typeof data === "string"
      ? data
      : (data?.url ?? data?.imageUrl ?? data?.secure_url ?? data?.image?.url ?? null);

    if (!imageUrl) throw new Error(`could not find the image address in: ${JSON.stringify(data)}`);

    const absolute = new URL(imageUrl, new URL(BASE).origin).href;
    const reachable = await fetch(absolute).then((response) => response.status).catch(() => "unreachable");

    return `address: ${imageUrl}\n     fetching it gives: ${reachable}`;
  });

  await check("An image inside the story survives saving", async () => {
    if (!imageUrl) throw new Error("skipped: there is no image address");

    await save(id, {
      content: `<p>With an image</p><img src="${imageUrl}" alt="demo image">`,
    });

    const img = ((await edit(id)).content ?? "").match(/<img [^>]*>/i)?.[0];

    if (!img) throw new Error("the <img> tag was stripped when saving");

    return `kept: ${img}`;
  });

  await check("Cover image: PUT then DELETE /blogs/:id/cover", async () => {
    await addCover(id);

    const blog = await edit(id);
    const field = ["coverImage", "cover", "coverUrl"].find((name) => blog[name]);

    if (!field) throw new Error(`no cover field after uploading. Fields: ${keys(blog)}`);

    await me.call("DELETE", `/blogs/${id}/cover`);

    const after = await edit(id);
    const gone = !after[field]
      ? ("coverImage" in after ? "null" : "missing from the story")
      : "STILL THERE";

    return `the cover is stored in "${field}" as ${typeof blog[field] === "string" ? "plain text" : `an object with: ${keys(blog[field])}`}\n     after removing it, the field is: ${gone}`;
  });

  for (const [label, body] of [
    ["an empty title", { title: "" }],
    ["empty text", { content: "" }],
    ["no topics", { categories: [] }],
  ]) {
    await check(`Autosave with ${label}`, async () => {
      await save(id, body, { autosave: true });
      return "accepted";
    });
  }

  // ---- publishing: add one requirement at a time until the server says yes ----
  await check("What publishing requires (adds one thing at a time until it works)", async () => {
    await save(id, {
      title: "Editor check story",
      content: "<p>Ready to publish</p>",
      categories: [categoryId],
      tags: [],
    });

    const refused = [];

    const steps = [
      ["a title, a short text and a topic", async () => {}],
      ["+ a description", () => save(id, { description: LONG_DESCRIPTION })],
      ["+ a cover image", () => addCover(id)],
      ["+ a longer text", () => save(id, { content: LONG_HTML })],
      ["+ tags", () => save(id, { tags: ["alpha", "beta"] })],
    ];

    for (const [label, prepare] of steps) {
      await prepare();

      try {
        await setStatus(id, "published");

        const before = refused.length
          ? `\n     refused before that:\n       ${refused.join("\n       ")}`
          : "";

        return `publishable with: ${label}${before}`;
      } catch (error) {
        refused.push(`${label} → ${why(error).replace(/\n\s+/g, " ")}`);
      }
    }

    throw new Error(`refused every time:\n       ${refused.join("\n       ")}`);
  });

  await check("Unpublish: PATCH status unpublished", async () => {
    await setStatus(id, "unpublished");
    return "ok";
  });

  await check("Can an unpublished story be published again?", async () => {
    try {
      await setStatus(id, "published");
    } catch (error) {
      return `no: ${why(error)}`;
    }

    await setStatus(id, "unpublished");

    return "yes";
  });

  await check("Can an unpublished story be scheduled?", async () => {
    try {
      await setStatus(id, "scheduled", inAnHour());
      return "yes";
    } catch (error) {
      return `no: ${why(error)}`;
    }
  });

  // ---- scheduling uses fresh, fully ready stories ----
  let scheduledId = null;

  await check("Schedule: PATCH status scheduled with scheduledFor", async () => {
    const readyId = await makeReadyStory("Editor check: schedule");

    await setStatus(readyId, "scheduled", inAnHour());

    const blog = await edit(readyId);

    if (blog.status !== "scheduled") throw new Error(`status is "${blog.status}" after scheduling`);

    const field = ["scheduledFor", "scheduledAt", "publishAt"].find((name) => blog[name]);

    if (!field) throw new Error(`no schedule field in the story. Fields: ${keys(blog)}`);

    scheduledId = readyId;

    return `the schedule is stored in "${field}"`;
  });

  await check("Scheduled story back to draft: PATCH status draft", async () => {
    if (!scheduledId) throw new Error("skipped: scheduling failed");

    await setStatus(scheduledId, "draft");

    return `status is now "${(await edit(scheduledId)).status}"`;
  });

  await check("Can a scheduled story be published right away?", async () => {
    try {
      const readyId = await makeReadyStory("Editor check: publish from schedule");

      await setStatus(readyId, "scheduled", inAnHour());
      await setStatus(readyId, "published");

      return "yes";
    } catch (error) {
      return `no: ${why(error)}`;
    }
  });

  // ---- lists and cleanup ----
  await check("My stories: GET /blogs/mine", async () => {
    const { items, where } = findList((await me.call("GET", "/blogs/mine?limit=3")).data);
    if (items.length === 0) throw new Error("the list came back empty");

    const drafts = findList((await me.call("GET", "/blogs/mine?status=draft&limit=3")).data).items;

    return `items at ${where} · fields: ${keys(items[0])} · the status filter works (${drafts.length} drafts)`;
  });

  await check("Delete: DELETE /blogs/:id", async () => {
    let removed = 0;

    for (const created of createdIds.filter(Boolean)) {
      await me.call("DELETE", `/blogs/${created}`);
      removed += 1;
    }

    createdIds.length = 0;

    return `${removed} test stories removed`;
  });

  console.log("\n there is error copy the error message make note.\n");
}

main()
  .catch((error) => {
    console.error(`\n❌ ${error.message}`);

    if (/fetch failed/i.test(error.message)) {
      console.error("   Is the backend running? Start it with:  npm run dev");
    }
  })
  .finally(() => {
    if (createdIds.length > 0) {
      console.log("(Some test stories may remain in demo_ava's drafts. You can delete them in My articles.)");
    }
  });