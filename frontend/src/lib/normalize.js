// The API's answers are turned into one predictable shape here, so the rest of the
// app never has to guess field names.

const pick = (source, ...keys) => {
  for (const key of keys) {
    const value = source?.[key];
    if (value !== undefined && value !== null) return value;
  }
  return undefined;
};

const count = (value) => (Array.isArray(value) ? value.length : Number(value) || 0);
const imageUrl = (value) => (typeof value === "string" ? value : value?.url || null);

export const idOf = (value) =>
  value && typeof value === "object" ? (value._id ?? value.id ?? null) : (value ?? null);

// ---- pulling things out of the { success, message, data, meta } envelope ----
export function extractList(response, ...keys) {
  const data = response?.data;
  if (Array.isArray(data)) return data;
  for (const key of [...keys, "items", "results", "docs"]) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return [];
}

export function extractItem(response, ...keys) {
  const data = response?.data;
  for (const key of keys) {
    if (data?.[key] && typeof data[key] === "object" && !Array.isArray(data[key])) return data[key];
  }
  return data ?? null;
}

export function normalizeMeta(meta, itemCount = 0) {
  const total = Number(pick(meta, "total", "totalItems")) || itemCount;
  const limit = Number(pick(meta, "limit", "pageSize")) || itemCount || 10;
  const page = Number(pick(meta, "page", "currentPage")) || 1;
  const totalPages = Number(pick(meta, "totalPages", "pages")) || Math.max(1, Math.ceil(total / limit));
  return {
    total,
    limit,
    page,
    totalPages,
    hasNext: meta?.hasNext ?? page < totalPages,
    hasPrev: meta?.hasPrev ?? page > 1,
  };
}

export const extractMeta = (response, itemCount) =>
  normalizeMeta(response?.meta ?? response?.data?.meta ?? response?.data?.pagination, itemCount);

// ---- single things ----
export function normalizeCategory(raw) {
  if (!raw) return null;
  if (typeof raw !== "object") return { id: raw, name: null, slug: null, postCount: 0 };
  return {
    id: idOf(raw),
    name: raw.name ?? raw.title ?? null,
    slug: raw.slug ?? null,
    description: raw.description ?? "",
    postCount: count(pick(raw, "blogCount", "blogsCount", "postCount", "postsCount", "count")),
  };
}

export function normalizeAuthor(raw) {
  if (!raw) return { id: null };
  if (typeof raw !== "object") return { id: raw };
  return { ...raw, id: idOf(raw) };
}

let warnedAboutBlog = false;

export function normalizeBlog(raw) {
  if (!raw || typeof raw !== "object") return null;

  if (import.meta.env.DEV && !warnedAboutBlog && (!raw.slug || !raw.title)) {
    warnedAboutBlog = true;
    console.warn("[normalize] A post is missing its slug or title. Compare the API response with src/lib/normalize.js.", raw);
  }

  const withViewer = { ...raw, ...(raw.viewer ?? raw.viewerState ?? {}) };
  const categories = Array.isArray(raw.categories) ? raw.categories : raw.category ? [raw.category] : [];

  return {
    id: idOf(raw),
    slug: raw.slug,
    title: raw.title || "Untitled",
    description: pick(raw, "description", "excerpt", "summary") ?? "",
    content: raw.content ?? "",
    coverUrl: imageUrl(pick(raw, "coverImage", "cover", "coverUrl", "image")),
    author: normalizeAuthor(pick(raw, "author", "user", "authorId")),
    categories: categories.map(normalizeCategory).filter((category) => category?.name),
    tags: (Array.isArray(raw.tags) ? raw.tags : [])
      .map((tag) => (typeof tag === "string" ? tag : tag?.name))
      .filter(Boolean),
    readingTime: Number(pick(raw, "readingTime", "readTime", "readingTimeMinutes")) || null,
    publishedAt: pick(raw, "publishedAt", "createdAt"),
    updatedAt: raw.updatedAt,
    likes: count(pick(raw, "likesCount", "likeCount", "likes")),
    comments: count(pick(raw, "commentsCount", "commentCount", "comments")),
    views: count(pick(raw, "viewsCount", "viewCount", "views")),
    liked: Boolean(pick(withViewer, "isLiked", "liked", "likedByMe", "hasLiked")),
    bookmarked: Boolean(pick(withViewer, "isBookmarked", "bookmarked", "bookmarkedByMe", "hasBookmarked")),
    featured: Boolean(pick(raw, "featured", "isFeatured")),
  };
}

export function normalizeComment(raw) {
  if (!raw || typeof raw !== "object") return null;
  return {
    id: idOf(raw),
    content: pick(raw, "content", "text") ?? "",
    author: normalizeAuthor(pick(raw, "author", "user")),
    createdAt: raw.createdAt,
    replyCount: count(pick(raw, "repliesCount", "replyCount", "replies")),
    isDeleted: Boolean(pick(raw, "isDeleted", "deleted")),
  };
}

// Followers and following lists may wrap each person: { follower: {...} } or { user: {...} }
export function unwrapPerson(raw) {
  for (const key of ["follower", "following", "user"]) {
    const value = raw?.[key];
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  }
  return raw;
}

export function normalizeProfile(raw) {
  if (!raw || typeof raw !== "object") return null;
  const counts = { ...raw, ...(raw.stats ?? raw.counts ?? {}) };
  const withViewer = { ...raw, ...(raw.viewer ?? {}) };
  return {
    ...raw,
    id: idOf(raw),
    username: raw.username,
    cover: imageUrl(pick(raw, "coverPicture", "coverImage", "cover")),
    followers: count(pick(counts, "followersCount", "followers")),
    following: count(pick(counts, "followingCount", "following")),
    posts: count(pick(counts, "blogsCount", "postsCount", "articlesCount", "blogCount", "posts")),
    // undefined means "the API didn't say", and the Follow button then stays hidden
    isFollowing: pick(withViewer, "isFollowing", "followedByMe", "viewerIsFollowing"),
    joinedAt: pick(raw, "createdAt", "joinedAt"),
  };
}