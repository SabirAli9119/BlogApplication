import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { extractList, extractMeta, idOf, normalizeBlog } from "@/lib/normalize";

const unwrapBlog = (raw) => raw?.blog ?? raw?.post ?? raw?.story ?? raw?.article ?? raw;

function toLibraryPage(response, ...keys) {
  const items = extractList(response, ...keys)
    .map((raw) => {
      const blog = normalizeBlog(unwrapBlog(raw));
      if (!blog) return null;
      const wrapped = unwrapBlog(raw) !== raw;
      const when = wrapped ? (raw.savedAt ?? raw.readAt ?? raw.lastReadAt ?? raw.viewedAt ?? raw.createdAt ?? null) : null;
      return { ...blog, when };
    })
    .filter(Boolean);
  return { items, meta: extractMeta(response, items.length) };
}

export function useBookmarks(page) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["library", "bookmarks", page, idOf(user)],
    queryFn: ({ signal }) =>
      api.get("/bookmarks", { params: { page, limit: 10 }, signal }).then((response) => toLibraryPage(response, "bookmarks", "blogs")),
    placeholderData: keepPreviousData,
  });
}

export function useRemoveBookmark() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (blogId) => api.delete(`/bookmarks/${blogId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library", "bookmarks"] });
      queryClient.invalidateQueries({ queryKey: ["blogs", "detail"] });
      toast.success("Removed from bookmarks");
    },
    onError: (error) => toast.error(error.message || "Couldn't remove that bookmark."),
  });
}

export function useHistory(page) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["library", "history", page, idOf(user)],
    queryFn: ({ signal }) =>
      api.get("/users/me/reading-history", { params: { page, limit: 10 }, signal }).then((response) =>
        toLibraryPage(response, "history", "blogs", "items")
      ),
    placeholderData: keepPreviousData,
  });
}

export function useRemoveHistoryItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (blogId) => api.delete(`/users/me/reading-history/${blogId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["library", "history"] }),
    onError: (error) => toast.error(error.message || "Couldn't remove that story."),
  });
}

export function useClearHistory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete("/users/me/reading-history"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library", "history"] });
      toast.success("Reading history cleared");
    },
    onError: (error) => toast.error(error.message || "Couldn't clear your history."),
  });
}