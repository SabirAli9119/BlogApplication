import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";

const DETAIL = ["blogs", "detail"];

const saveCopy = (queryClient, queryKey) => queryClient.getQueriesData({ queryKey });
const restoreCopy = (queryClient, saved) => saved?.forEach(([key, data]) => queryClient.setQueryData(key, data));

function patchBlog(queryClient, blogId, makePatch) {
  queryClient.setQueriesData({ queryKey: DETAIL }, (old) => (old && old.id === blogId ? { ...old, ...makePatch(old) } : old));
}

export function useToggleLike() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ blogId, liked }) =>
      liked ? api.delete(`/blogs/${blogId}/like`) : api.post(`/blogs/${blogId}/like`),
    onMutate: async ({ blogId, liked }) => {
      await queryClient.cancelQueries({ queryKey: DETAIL });
      const saved = saveCopy(queryClient, DETAIL);
      patchBlog(queryClient, blogId, (old) => ({ liked: !liked, likes: Math.max(0, old.likes + (liked ? -1 : 1)) }));
      return { saved };
    },
    onError: (error, _variables, context) => {
      restoreCopy(queryClient, context?.saved);
      toast.error(error.message || "Couldn't update your like.");
    },
  });
}

export function useToggleBookmark() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ blogId, bookmarked }) =>
      bookmarked ? api.delete(`/bookmarks/${blogId}`) : api.post(`/bookmarks/${blogId}`),
    onMutate: async ({ blogId, bookmarked }) => {
      await queryClient.cancelQueries({ queryKey: DETAIL });
      const saved = saveCopy(queryClient, DETAIL);
      patchBlog(queryClient, blogId, () => ({ bookmarked: !bookmarked }));
      return { saved };
    },
    onSuccess: (_data, { bookmarked }) => toast.success(bookmarked ? "Removed from bookmarks" : "Saved to bookmarks"),
    onError: (error, _variables, context) => {
      restoreCopy(queryClient, context?.saved);
      toast.error(error.message || "Couldn't update your bookmark.");
    },
  });
}

const PROFILES = ["users", "profile"];
const FOLLOW_LISTS = ["users", "follows"];

export function useToggleFollow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ target, following }) => {
      const path = `/users/${encodeURIComponent(target)}/follow`;
      return following ? api.delete(path) : api.post(path);
    },
    onMutate: async ({ target, following }) => {
      await queryClient.cancelQueries({ queryKey: ["users"] });
      const saved = { profiles: saveCopy(queryClient, PROFILES), lists: saveCopy(queryClient, FOLLOW_LISTS) };
      const isTarget = (person) => person && (person.username === target || person.id === target);

      queryClient.setQueriesData({ queryKey: PROFILES }, (old) =>
        isTarget(old)
          ? { ...old, isFollowing: !following, followers: Math.max(0, old.followers + (following ? -1 : 1)) }
          : old
      );
      queryClient.setQueriesData({ queryKey: FOLLOW_LISTS }, (old) =>
        old?.items ? { ...old, items: old.items.map((person) => (isTarget(person) ? { ...person, isFollowing: !following } : person)) } : old
      );
      return { saved };
    },
    onError: (error, _variables, context) => {
      restoreCopy(queryClient, context?.saved?.profiles);
      restoreCopy(queryClient, context?.saved?.lists);
      toast.error(error.message || "Couldn't update that.");
    },
  });
}