import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { extractItem, extractList, extractMeta, idOf, normalizeBlog, normalizeCategory } from "@/lib/normalize";

const toBlogs = (response) => extractList(response, "blogs", "posts").map(normalizeBlog).filter(Boolean);

const toPage = (response) => {
  const items = toBlogs(response);
  return { items, meta: extractMeta(response, items.length) };
};

// Search, browse and "posts by this author" all use this one
export function useBlogList(params = {}, options = {}) {
  return useQuery({
    queryKey: ["blogs", "list", params],
    queryFn: ({ signal }) => api.get("/blogs", { params, signal }).then(toPage),
    placeholderData: keepPreviousData, // keep the old page on screen while the next one loads
    ...options,
  });
}

export function useTrending(limit = 5) {
  return useQuery({
    queryKey: ["blogs", "trending", limit],
    queryFn: ({ signal }) => api.get("/blogs/trending", { params: { limit }, signal }).then(toBlogs),
  });
}

export function useFeatured(limit = 4) {
  return useQuery({
    queryKey: ["blogs", "featured", limit],
    queryFn: ({ signal }) => api.get("/blogs/featured", { params: { limit }, signal }).then(toBlogs),
  });
}

export function useRecommended(limit = 4, enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["blogs", "recommended", limit, idOf(user)],
    queryFn: ({ signal }) => api.get("/blogs/recommended", { params: { limit }, signal }).then(toBlogs),
    enabled,
  });
}

// One story. It includes "did I like it?", so the key contains who is looking.
export function useBlog(slug) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["blogs", "detail", slug, idOf(user)],
    queryFn: ({ signal }) =>
      api.get(`/blogs/${encodeURIComponent(slug)}`, { signal }).then((response) => normalizeBlog(extractItem(response, "blog", "post"))),
  });
}

export function useRelated(blogId, limit = 3) {
  return useQuery({
    queryKey: ["blogs", "related", blogId, limit],
    queryFn: ({ signal }) => api.get(`/blogs/${blogId}/related`, { params: { limit }, signal }).then(toBlogs),
    enabled: Boolean(blogId),
  });
}

export function useSearchSuggestions(q) {
  const text = q.trim();
  return useQuery({
    queryKey: ["blogs", "suggestions", text],
    queryFn: ({ signal }) =>
      api.get("/blogs/search-suggestions", { params: { q: text }, signal }).then((response) => extractList(response, "suggestions")),
    enabled: text.length >= 2,
    staleTime: 60_000,
  });
}

const toCategories = (response) =>
  extractList(response, "categories").map(normalizeCategory).filter((category) => category?.name);

export function useCategories() {
  return useQuery({
    queryKey: ["categories", "all"],
    queryFn: ({ signal }) => api.get("/categories", { signal }).then(toCategories),
    staleTime: 5 * 60_000,
  });
}

export function usePopularCategories() {
  return useQuery({
    queryKey: ["categories", "popular"],
    queryFn: ({ signal }) => api.get("/categories/popular", { signal }).then(toCategories),
    staleTime: 5 * 60_000,
  });
}