import { describe, test, expect, beforeAll, afterAll } from "@jest/globals";
import supertest from "supertest";
import { startTestApp, stopTestApp, createUser, loginAgent } from "./helpers/setup.js";

let ctx, author, authorAgent, otherAgent, category;
const text = `<p>${"Some words here. ".repeat(10)}</p>`;

beforeAll(async () => {
  ctx = await startTestApp();
  category = await ctx.models.Category.create({ name: "Tech", slug: "tech" });
  author = await createUser(ctx.models, "author");
  const other = await createUser(ctx.models, "other");
  authorAgent = await loginAgent(ctx.app, author);
  otherAgent = await loginAgent(ctx.app, other);
});
afterAll(async () => {
  await stopTestApp(ctx);
});

const publicIds = async () => (await supertest(ctx.app).get("/api/blogs?limit=50")).body.data.map((b) => b._id);
let post;

describe("writing", () => {
  test("a new post is a draft with a placeholder title", async () => {
    const res = await authorAgent.post("/api/blogs").send({});
    expect(res.status).toBe(201);
    post = res.body.data.blog;
    expect(post.status).toBe("draft");
    expect(post.title).toBe("Untitled draft");
  });

  test("clients cannot choose the status, author, counters or slug", async () => {
    const res = await authorAgent.post("/api/blogs").send({ status: "published", author: String(author._id), views: 999, slug: "hacked" });
    const blog = res.body.data.blog;
    expect(blog.status).toBe("draft");
    expect(blog.views).toBe(0);
    expect(blog.slug).not.toBe("hacked");
  });

  test("drafts are invisible to visitors", async () => {
    expect(await publicIds()).not.toContain(post._id);
    expect((await supertest(ctx.app).get(`/api/blogs/${post.slug}`)).status).toBe(404);
  });

  test("saving cleans the HTML, normalizes tags and updates the reading time", async () => {
    const dirty = `<script>alert(1)</script><p onclick="x()">Hello</p>${text}`;
    const res = await authorAgent.put(`/api/blogs/${post._id}`).send({
      title: "A proper title", content: dirty, tags: ["  React ", "react", "Node JS"], categories: [String(category._id)],
    });
    expect(res.status).toBe(200);
    const blog = res.body.data.blog;
    post = blog; // the new title gave the draft a new slug, so keep the latest copy
    expect(blog.content).not.toMatch(/<script|onclick/);
    expect(blog.tags).toEqual(["react", "node-js"]);
    expect(blog.readingTime).toBeGreaterThanOrEqual(1);
  });
});

describe("publishing", () => {
  test("a post without a category cannot be published", async () => {
    const draft = (await authorAgent.post("/api/blogs").send({ title: "No category here", content: text })).body.data.blog;
    const res = await authorAgent.patch(`/api/blogs/${draft._id}/status`).send({ status: "published" });
    expect(res.status).toBe(422);
    expect(res.body.details.map((d) => d.field)).toContain("categories");
  });

  test("a ready post can be published, and then everyone can read it", async () => {
    const res = await authorAgent.patch(`/api/blogs/${post._id}/status`).send({ status: "published" });
    expect(res.status).toBe(200);
    expect(res.body.data.blog.status).toBe("published");
    expect(await publicIds()).toContain(post._id);

    const detail = await supertest(ctx.app).get(`/api/blogs/${post.slug}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.blog.author.username).toBe(author.username);
    expect(detail.body.data.blog.author.email).toBeUndefined();
  });

  test("the slug stays the same after a rename", async () => {
    const res = await authorAgent.put(`/api/blogs/${post._id}`).send({ title: "A completely new title" });
    expect(res.body.data.blog.slug).toBe(post.slug);
  });
});

describe("ownership", () => {
  test("other users cannot open, edit, publish or delete it", async () => {
    expect((await otherAgent.get(`/api/blogs/${post._id}/edit`)).status).toBe(404);
    expect((await otherAgent.put(`/api/blogs/${post._id}`).send({ title: "Hijacked" })).status).toBe(404);
    expect((await otherAgent.patch(`/api/blogs/${post._id}/status`).send({ status: "unpublished" })).status).toBe(404);
    expect((await otherAgent.delete(`/api/blogs/${post._id}`)).status).toBe(404);
  });
});

describe("scheduling", () => {
  test("a scheduled post goes live when its time has come", async () => {
    const draft = (await authorAgent.post("/api/blogs").send({})).body.data.blog;
    await authorAgent.put(`/api/blogs/${draft._id}`).send({ title: "Scheduled one", content: text, categories: [String(category._id)] });

    const tooSoon = await authorAgent.patch(`/api/blogs/${draft._id}/status`).send({ status: "scheduled", scheduledFor: new Date(Date.now() + 60000).toISOString() });
    expect(tooSoon.status).toBe(422);

    const ok = await authorAgent.patch(`/api/blogs/${draft._id}/status`).send({ status: "scheduled", scheduledFor: new Date(Date.now() + 3600000).toISOString() });
    expect(ok.status).toBe(200);
    expect(await publicIds()).not.toContain(draft._id);

    await ctx.models.Blog.updateOne({ _id: draft._id }, { scheduledFor: new Date(Date.now() - 60000) });
    const { publishDueBlogs } = await import("../jobs/publishScheduledBlogs.job.js");
    expect(await publishDueBlogs()).toBe(1);
    expect(await publicIds()).toContain(draft._id);
  });
});

describe("deleting", () => {
  test("a deleted post disappears from the public list and its page", async () => {
    expect((await authorAgent.delete(`/api/blogs/${post._id}`)).status).toBe(200);
    expect(await publicIds()).not.toContain(post._id);
    expect((await supertest(ctx.app).get(`/api/blogs/${post.slug}`)).status).toBe(404);
  });
});