
import { idOf, normalizeBlog } from "./normalize";
import { mapFieldErrors } from "./forms";

const first = (raw, ...keys) => {
  for (const key of keys) {
    const value = raw?.[key];
    if (value !== undefined && value !== null) return value;
  }
  return undefined;
};

const has = (raw, ...keys) => keys.some((key) => raw?.[key] !== undefined);

const imageUrl = (value) =>
  typeof value === "string" ? value : value?.url || null;

const tagName = (tag) =>
  typeof tag === "string" ? tag : tag?.name;

export const definedOnly = (object) =>
  Object.fromEntries(
    Object.entries(object ?? {}).filter(([, value]) => value !== undefined)
  );

// A blank draft can come back with a stand-in title such as "Untitled draft".
// The editor treats that as "no title yet".
export const isPlaceholderTitle = (title) =>
  !title ||
  /^untitled( draft| story| post)?$/i.test(String(title).trim());

// Anything the API did not send stays undefined, so merging never wipes a value.
export function normalizeStory(raw) {
  if (!raw || typeof raw !== "object") return null;

  const categories = Array.isArray(raw.categories)
    ? raw.categories
    : raw.category
      ? [raw.category]
      : undefined;

  return {
    id: idOf(raw),
    slug: raw.slug,
    title: raw.title,
    description: first(raw, "description", "excerpt", "summary"),
    content: raw.content,
    categoryIds: categories?.map(idOf).filter(Boolean),
    tags: Array.isArray(raw.tags)
      ? raw.tags.map(tagName).filter(Boolean)
      : undefined,
    status: raw.status,
    scheduledFor: first(raw, "scheduledFor", "scheduledAt", "publishAt"),
    publishedAt: raw.publishedAt,
    updatedAt: raw.updatedAt,
    coverUrl: has(raw, "coverImage", "cover", "coverUrl")
      ? imageUrl(first(raw, "coverImage", "cover", "coverUrl"))
      : undefined,
  };
}

// One row of "My articles"
export function normalizeMine(raw) {
  const blog = normalizeBlog(raw);

  if (!blog) return null;

  return {
    ...blog,
    status: raw.status ?? "draft",
    scheduledFor: first(raw, "scheduledFor", "scheduledAt", "publishAt"),
    isPlaceholder: isPlaceholderTitle(raw.title),
  };
}

export const EMPTY_FIELDS = {
  title: "",
  description: "",
  content: "",
  categoryIds: [],
  tags: [],
};

export const NEW_META = {
  id: null,
  slug: undefined,
  status: "draft",
  scheduledFor: undefined,
  publishedAt: undefined,
  updatedAt: undefined,
  coverUrl: null,
};

export const toFields = (story) => ({
  title: isPlaceholderTitle(story?.title) ? "" : story.title,
  description: story?.description ?? "",
  content: story?.content ?? "",
  categoryIds: story?.categoryIds ?? [],
  tags: story?.tags ?? [],
});

export const metaOf = (story) => ({
  id: story?.id,
  slug: story?.slug,
  status: story?.status,
  scheduledFor: story?.scheduledFor,
  publishedAt: story?.publishedAt,
  updatedAt: story?.updatedAt,
  coverUrl: story?.coverUrl,
});

export const emptyInitial = () => ({
  fields: EMPTY_FIELDS,
  meta: NEW_META,
});

export const initialFromStory = (story) => ({
  fields: toFields(story),
  meta: { ...NEW_META, ...definedOnly(metaOf(story)) },
});

// What we send to the API.
// Blank titles and descriptions are left out (the server keeps its stand-in).
// Text and lists are always sent.
export function toPayload(fields) {
  return {
    ...(fields.title.trim() && { title: fields.title.trim() }),
    ...(fields.description.trim() && {
      description: fields.description.trim(),
    }),
    content: fields.content,
    categories: fields.categoryIds,
    tags: fields.tags,
  };
}

export function publishProblems(fields) {
  const problems = [];

  if (!fields.title.trim()) problems.push("Add a title");
  if (!fields.content.trim()) problems.push("Write your story");
  if (fields.categoryIds.length === 0) {
    problems.push("Choose at least one topic");
  }

  return problems;
}

// ---- Date and time for the schedule picker ----
const pad = (number) => String(number).padStart(2, "0");

export const toLocalInput = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;

// The earliest time that can be picked: five minutes from now.
export const minScheduleValue = () =>
  toLocalInput(new Date(Date.now() + 5 * 60_000));

// Convert API validation errors into readable messages.
// Example: "Validation failed: description: must be at least 20 characters"
export function describeError(error) {
  const messages = Object.entries(
    mapFieldErrors(error?.details)
  ).map(([field, message]) =>
    field === "_form" ? message : `${field}: ${message}`
  );

  return messages.length > 0
    ? `${error.message}: ${messages.join("; ")}`
    : error.message;
}
