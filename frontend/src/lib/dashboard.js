import { normalizeBlog } from "./normalize";

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const isDateLike = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value);

// "totalViews" → "Total views"
export const humanize = (key) =>
  String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/^./, (letter) => letter.toUpperCase());

// ---- totals: the big numbers ----
const SKIP_KEYS = new Set(["page", "limit", "__v", "days", "range"]);

function numericEntries(object) {
  return Object.entries(object)
    .filter(([key, value]) => isNumber(value) && !SKIP_KEYS.has(key))
    .map(([key, value]) => ({ key, label: humanize(key), value }));
}

export function extractTotals(data) {
  if (!isObject(data)) return [];
  for (const key of ["totals", "summary", "stats", "counts", "overview", "metrics"]) {
    if (isObject(data[key])) {
      const entries = numericEntries(data[key]);
      if (entries.length > 0) return entries;
    }
  }
  const top = numericEntries(data);
  if (top.length > 0) return top;
  for (const value of Object.values(data)) {
    if (isObject(value)) {
      const entries = numericEntries(value);
      if (entries.length >= 2) return entries;
    }
  }
  return [];
}

const PRIORITY = ["view", "read", "like", "comment", "follower", "bookmark", "article", "stor", "post", "publish", "draft"];

export function prioritize(entries) {
  const rank = (entry) => {
    const index = PRIORITY.findIndex((word) => entry.key.toLowerCase().includes(word));
    return index === -1 ? PRIORITY.length : index;
  };
  return [...entries].sort((a, b) => rank(a) - rank(b));
}

// ---- the chart: rows with a date and some numbers ----
function rowInfo(value) {
  if (!Array.isArray(value) || value.length === 0 || !value.every(isObject)) return null;
  const dateKey = Object.keys(value[0]).find((key) => isDateLike(value[0][key]));
  return dateKey ? { rows: value, dateKey } : null;
}

function collectRowArrays(node, key, found, depth) {
  if (Array.isArray(node)) {
    const info = rowInfo(node);
    if (info) found.push({ key, ...info });
    return;
  }
  if (isObject(node) && depth < 4) {
    for (const [childKey, child] of Object.entries(node)) collectRowArrays(child, childKey, found, depth + 1);
  }
}

const GENERIC = new Set(["count", "value", "total"]);

// Understands two shapes:
//   [{ date, views, likes, comments }, ...]                        one list of rows
//   { views: [{ date, count }], likes: [{ date, count }] }         one list per metric
export function extractSeries(data) {
  const found = [];
  collectRowArrays(data, "", found, 0);
  if (found.length === 0) return null;

  const numbersIn = (entry) =>
    Object.keys(entry.rows[0]).filter((key) => key !== entry.dateKey && isNumber(entry.rows[0][key]));
  const isSingleGeneric = (entry) => {
    const names = numbersIn(entry);
    return names.length === 1 && GENERIC.has(names[0]);
  };

  const byDate = new Map();
  const metrics = [];
  const add = (date, metric, value) => {
    const day = String(date).slice(0, 10);
    const row = byDate.get(day) ?? { date: day };
    row[metric] = value;
    byDate.set(day, row);
  };

  if (isSingleGeneric(found[0])) {
    for (const entry of found.filter(isSingleGeneric)) {
      const valueKey = numbersIn(entry)[0];
      const metric = entry.key || "total";
      metrics.push({ key: metric, label: humanize(metric) });
      entry.rows.forEach((row) => add(row[entry.dateKey], metric, row[valueKey]));
    }
  } else {
    const entry = found[0];
    for (const key of numbersIn(entry)) metrics.push({ key, label: humanize(key) });
    entry.rows.forEach((row) =>
      metrics.forEach(({ key }) => add(row[entry.dateKey], key, isNumber(row[key]) ? row[key] : 0))
    );
  }

  const rows = [...byDate.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((row) => {
      const full = { ...row };
      metrics.forEach(({ key }) => {
        if (full[key] === undefined) full[key] = 0;
      });
      return full;
    });

  return metrics.length > 0 && rows.length > 0 ? { rows, metrics } : null;
}

// ---- top stories: a list of things that have a title ----
const ARTICLE_KEYS = ["topArticles", "topBlogs", "topPosts", "topStories", "articles", "blogs", "posts", "top"];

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

export function extractArticles(data) {
  const candidates = [];
  const walk = (node, key, depth) => {
    if (Array.isArray(node)) {
      const items = node.map(flattenArticle);
      if (items.length > 0 && items.every((entry) => entry && typeof entry.title === "string")) {
        candidates.push({ key, items });
      }
      return;
    }
    if (isObject(node) && depth < 3) {
      for (const [childKey, child] of Object.entries(node)) walk(child, childKey, depth + 1);
    }
  };
  walk(data, "", 0);

  const best = candidates.find((candidate) => ARTICLE_KEYS.includes(candidate.key)) ?? candidates[0];
  return best ? best.items.map(normalizeBlog).filter(Boolean) : [];
}

// ---- recent activity: a list of things that have a message and a time ----
export function extractActivity(data) {
  let found = null;
  const walk = (node, depth) => {
    if (found) return;
    if (Array.isArray(node)) {
      const ok = node.length > 0 && node.every((entry) => isObject(entry) && typeof (entry.message ?? entry.text) === "string" && entry.createdAt);
      if (ok) found = node;
      return;
    }
    if (isObject(node) && depth < 3) Object.values(node).forEach((child) => walk(child, depth + 1));
  };
  walk(data, 0);

  return (found ?? []).slice(0, 8).map((entry, index) => ({
    id: entry._id ?? entry.id ?? index,
    message: entry.message ?? entry.text,
    createdAt: entry.createdAt,
  }));
}