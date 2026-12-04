import { describe, test, expect, beforeAll } from "@jest/globals";
import { maskIp } from "../utils/maskIp.js";
import { generateSlug } from "../utils/slug.js";
import { calculateReadingTime } from "../utils/readingTime.js";
import { publicIdFromUrl, extractImageIds } from "../utils/imageIds.js";
import { dayKey } from "../utils/dates.js";

let sanitizeContent, toPlainText, extractMentions, resolveRange, findOrphans;

beforeAll(async () => {
  // these modules read the environment when they load
  Object.assign(process.env, {
    NODE_ENV: "test",
    MONGO_URI: "mongodb://127.0.0.1:27017/unused",
    JWT_ACCESS_SECRET: "x".repeat(40),
    JWT_REFRESH_SECRET: "y".repeat(40),
    SERVER_URL: "http://localhost:5000",
    CLOUDINARY_CLOUD_NAME: "demo",
  });
  ({ sanitizeContent, toPlainText } = await import("../utils/sanitizeHtml.js"));
  ({ extractMentions } = await import("../services/mention.service.js"));
  ({ resolveRange } = await import("../services/analytics.service.js"));
  ({ findOrphans } = await import("../jobs/orphanImages.job.js"));
});

describe("HTML sanitizing", () => {
  test("removes scripts, event handlers, javascript: links and foreign images", () => {
    const dirty =
      '<p>Hi <strong>there</strong></p><script>alert(1)</script><img src="https://evil.example/x.png" onerror="alert(1)">' +
      '<a href="javascript:alert(1)">bad</a><a href="https://example.com">good</a>';
    const clean = sanitizeContent(dirty);
    expect(clean).not.toMatch(/<script|onerror|evil\.example|javascript:/i);
    expect(clean).toContain("<strong>there</strong>");
    expect(clean).toContain('rel="noopener noreferrer nofollow ugc"');
  });

  test("keeps images from our own storage", () => {
    expect(sanitizeContent('<img src="http://localhost:5000/uploads/a.png" alt="x">')).toContain("uploads/a.png");
    expect(sanitizeContent('<img src="https://res.cloudinary.com/demo/image/upload/v1/blogify/blog-images/a.jpg">')).toContain("cloudinary");
  });

  test("plain text has no markup and never turns entities back into angle brackets", () => {
    expect(toPlainText("<b>Hello</b> &lt;script&gt; world")).toBe("Hello script world");
  });
});

describe("maskIp", () => {
  test("masks the last part and recognises localhost", () => {
    expect(maskIp("203.0.113.9")).toBe("203.0.113.x");
    expect(maskIp("::ffff:203.0.113.9")).toBe("203.0.113.x");
    expect(maskIp("::1")).toBe("localhost");
    expect(maskIp("2001:db8:85a3:8d3:1319:8a2e:370:7348")).toBe("2001:db8:85a3:…");
    expect(maskIp(null)).toBeNull();
  });
});

describe("mentions", () => {
  test("finds usernames, ignores emails and too-short names, removes duplicates", () => {
    expect(extractMentions("Hi @Alice_1, and @bob! mail a@b.com @ab @bob")).toEqual(["alice_1", "bob"]);
  });
  test("keeps at most five", () => {
    expect(extractMentions("@aaa @bbb @ccc @ddd @eee @fff @ggg")).toHaveLength(5);
  });
});

describe("date ranges", () => {
  test("presets and defaults", () => {
    expect(resolveRange({ range: "7d" }).days).toBe(7);
    expect(resolveRange({}).days).toBe(30);
  });
  test("rejects a backwards range and one longer than a year", () => {
    expect(() => resolveRange({ from: "2026-02-10", to: "2026-02-01" })).toThrow();
    expect(() => resolveRange({ from: "2020-01-01" })).toThrow();
  });
  test("future days are clamped to today", () => {
    const future = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
    expect(dayKey(resolveRange({ range: "7d", to: future }).end)).toBe(new Date().toISOString().slice(0, 10));
  });
});

describe("slugs and reading time", () => {
  test("slugs are readable and unique-ish", () => {
    expect(generateSlug("Hello World")).toMatch(/^hello-world-[0-9a-f]{6}$/);
    expect(generateSlug("हिन्दी")).toMatch(/^post-[0-9a-f]{6}$/); // non-Latin titles still get a slug
  });
  test("reading time counts words, not markup", () => {
    expect(calculateReadingTime("")).toBe(1);
    expect(calculateReadingTime(`<p>${"word ".repeat(200)}</p>`)).toBe(1);
    expect(calculateReadingTime(`<p>${"word ".repeat(400)}</p>`)).toBe(2);
  });
});

describe("image ids and orphans", () => {
  test("recognises our own image URLs", () => {
    expect(publicIdFromUrl("https://res.cloudinary.com/demo/image/upload/v1700000000/blogify/blog-images/abc123.jpg")).toBe("blogify/blog-images/abc123");
    expect(publicIdFromUrl("https://res.cloudinary.com/demo/image/upload/c_fill,w_300/v1700000000/blogify/blog-images/abc123.png")).toBe("blogify/blog-images/abc123");
    expect(publicIdFromUrl("http://localhost:5000/uploads/9f1c.png")).toBe("local:9f1c.png");
    expect(publicIdFromUrl("https://example.com/pic.png")).toBeNull();
  });
  test("extracts every image of a post", () => {
    const html = '<img src="http://localhost:5000/uploads/a.png"><p>x</p><img alt="y" src="https://res.cloudinary.com/demo/image/upload/v1/blogify/blog-images/z.jpg">';
    expect(extractImageIds(html)).toEqual(["local:a.png", "blogify/blog-images/z"]);
  });
  test("only unreferenced images older than a day are orphans", () => {
    const now = new Date("2026-11-30T12:00:00Z");
    const stored = [
      { publicId: "a", createdAt: new Date("2026-11-20T00:00:00Z") },
      { publicId: "b", createdAt: new Date("2026-11-20T00:00:00Z") },
      { publicId: "c", createdAt: new Date("2026-11-30T06:00:00Z") },
    ];
    expect(findOrphans(stored, new Set(["a"]), now).map((i) => i.publicId)).toEqual(["b"]);
  });
});