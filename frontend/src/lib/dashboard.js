import { normalizeBlog } from "./normalize";

/* ------------------------------- Primitives ------------------------------- */

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isNumber = (value) =>
  typeof value === "number" && Number.isFinite(value);

const isDateLike = (value) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value);

/** "totalViews" → "Total views" */
export const humanize = (key) =>
  String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/^./, (letter) => letter.toUpperCase());

/* --------------------------------- Totals --------------------------------- */

// Keys that are metadata, not user-facing metrics.
const SKIP_KEYS = new Set(["page", "limit", "__v", "days", "range", "offset"]);

// Preferred containers, in priority order.
const TOTAL_CONTAINERS = [
  "totals",
  "summary",
  "stats",
  "counts",
  "overview",
  "metrics",
];

function numericEntries(object) {
  return Object.entries(object)
    .filter(([key, value]) => isNumber(value) && !SKIP_KEYS.has(key))
    .map(([key, value]) => ({ key, label: humanize(key), value }));
}

export function extractTotals(data) {
  if (!isObject(data)) return [];

  // 1. Explicit container
  for (const key of TOTAL_CONTAINERS) {
    if (isObject(data[key])) {
      const entries = numericEntries(data[key]);
      if (entries.length > 0) return entries;
    }
  }

  // 2. Top-level numerics
  const top = numericEntries(data);
  if (top.length > 0) return top;

  // 3. First nested object with ≥2 numerics
  for (const value of Object.values(data)) {
    if (isObject(value)) {
      const entries = numericEntries(value);
      if (entries.length >= 2) return entries;
    }
  }

  return [];
}

/* ------------------------------- Prioritize -------------------------------- */

// Ordered by likely importance. Matched as substrings, case-insensitive.
const PRIORITY = [
  "view",
  "read",
  "like",
  "comment",
  "follower",
  "bookmark",
  "article",
  "stor",
  "post",
  "publish",
  "draft",
];

const rankOf = (entry) => {
  const lower = entry.key.toLowerCase();
  const index = PRIORITY.findIndex((word) => lower.includes(word));
  return index === -1 ? PRIORITY.length : index;
};

/**
 * Sort totals so the most meaningful ones come first.
 * Stable: ties keep insertion order.
 */
export function prioritize(entries) {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => rankOf(a.entry) - rankOf(b.entry) || a.index - b.index)
    .map(({ entry }) => entry);
}

/* --------------------------------- Series --------------------------------- */

/**
 * A "row array" is an array of objects that all share at least one date-like
 * field. Returns `{ rows, dateKey }` or `null`.
 */
function rowInfo(value) {
  if (!Array.isArray(value) || value.length === 0 || !value.every(isObject)) {
    return null;
  }
  const dateKey = Object.keys(value[0]).find((key) =>
    value.every((row) => isDateLike(row[key]))
  );
  return dateKey ? { rows: value, dateKey } : null;
}

function collectRowArrays(node, key, found, depth) {
  if (Array.isArray(node)) {
    const info = rowInfo(node);
    if (info) found.push({ key, ...info });
    return;
  }
  if (isObject(node) && depth < 4) {
    for (const [childKey, child] of Object.entries(node)) {
      collectRowArrays(child, childKey, found, depth + 1);
    }
  }
}

// Generic numeric column names that don't tell us what the metric is.
const GENERIC = new Set(["count", "value", "total"]);

const numbersIn = (entry) =>
  Object.keys(entry.rows[0]).filter(
    (key) => key !== entry.dateKey && isNumber(entry.rows[0][key])
  );

const isSingleGeneric = (entry) => {
  const names = numbersIn(entry);
  return names.length === 1 && GENERIC.has(names[0]);
};

/**
 * Understands two shapes:
 *   [{ date, views, likes, comments }, ...]                    one list of rows
 *   { views: [{ date, count }], likes: [{ date, count }] }     one list per metric
 *
 * Returns `{ rows, metrics }` where:
 *   rows    : [{ date, <metricKey>: number, ... }] sorted ascending by date
 *   metrics : [{ key, label }]                     in stable display order
 */
export function extractSeries(data) {
  const found = [];
  collectRowArrays(data, "", found, 0);
  if (found.length === 0) return null;

  const byDate = new Map();
  const metrics = [];
  const seenMetrics = new Set();

  const addMetric = (key) => {
    if (seenMetrics.has(key)) return;
    seenMetrics.add(key);
    metrics.push({ key, label: humanize(key) });
  };

  const add = (date, metric, value) => {
    const day = String(date).slice(0, 10);
    const row = byDate.get(day) ?? { date: day };
    row[metric] = isNumber(value) ? value : 0;
    byDate.set(day, row);
  };

  if (isSingleGeneric(found[0])) {
    // Shape B: one array per metric, each row has { date, count }
    for (const entry of found.filter(isSingleGeneric)) {
      const valueKey = numbersIn(entry)[0];
      const metric = entry.key || "total";
      addMetric(metric);
      for (const row of entry.rows) add(row[entry.dateKey], metric, row[valueKey]);
    }
  } else {
    // Shape A: one array, multiple numeric columns
    const entry = found[0];
    for (const key of numbersIn(entry)) addMetric(key);
    for (const row of entry.rows) {
      for (const { key } of metrics) add(row[entry.dateKey], key, row[key]);
    }
  }

  if (metrics.length === 0) return null;

  // Ensure every row has every metric — animated charts need a complete series.
  const rows = [...byDate.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((row) => {
      const full = { ...row };
      for (const { key } of metrics) {
        if (full[key] === undefined) full[key] = 0;
      }
      return full;
    });

  return rows.length > 0 ? { rows, metrics } : null;
}

/* -------------------------------- Articles -------------------------------- */

// Container names that typically hold "top articles".
const ARTICLE_KEYS = [
  "topArticles",
  "topBlogs",
  "topPosts",
  "topStories",
  "articles",
  "blogs",
  "posts",
  "top",
];

function flattenArticle(raw) {
  if (!isObject(raw)) return null;
  const inner = raw.blog ?? raw.post ?? raw.article;
  if (!isObject(inner)) return raw;
  const rest = { ...raw };
  delete rest.blog;
  delete rest.post;
  delete rest.article;
  return { ...inner, ...rest };
}

/**
 * Find the best candidate array of article-like objects, normalize each
 * with `normalizeBlog`, and return non-null entries only.
 */
export function extractArticles(data) {
  const candidates = [];

  const walk = (node, key, depth) => {
    if (Array.isArray(node)) {
      const items = node.map(flattenArticle);
      if (
        items.length > 0 &&
        items.every((entry) => entry && typeof entry.title === "string")
      ) {
        candidates.push({ key, items });
      }
      return;
    }
    if (isObject(node) && depth < 3) {
      for (const [childKey, child] of Object.entries(node)) {
        walk(child, childKey, depth + 1);
      }
    }
  };

  walk(data, "", 0);

  // Prefer named containers; fall back to the first candidate found.
  const best =
    candidates.find((candidate) => ARTICLE_KEYS.includes(candidate.key)) ??
    candidates[0];

  if (!best) return [];
  return best.items
    .map((item) => {
      try {
        return normalizeBlog(item);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

/* -------------------------------- Activity -------------------------------- */

const ACTIVITY_LIMIT = 8;

export function extractActivity(data) {
  let found = null;

  const walk = (node, depth) => {
    if (found) return;
    if (Array.isArray(node)) {
      const ok =
        node.length > 0 &&
        node.every(
          (entry) =>
            isObject(entry) &&
            typeof (entry.message ?? entry.text) === "string" &&
            entry.createdAt
        );
      if (ok) found = node;
      return;
    }
    if (isObject(node) && depth < 3) {
      for (const child of Object.values(node)) walk(child, depth + 1);
    }
  };

  walk(data, 0);

  return (found ?? []).slice(0, ACTIVITY_LIMIT).map((entry, index) => ({
    id: entry._id ?? entry.id ?? `activity-${index}`,
    message: entry.message ?? entry.text,
    createdAt: entry.createdAt,
  }));
}