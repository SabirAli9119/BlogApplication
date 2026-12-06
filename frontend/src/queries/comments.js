import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { extractList, extractMeta, idOf, normalizeComment } from "@/lib/normalize";

const toCommentPage = (response) => {
  const items = extractList(response, "comments", "replies").map(normalizeComment).filter(Boolean);
  return { items, meta: extractMeta(response, items.length) };
};

const nextPage = (last) => (last.meta.hasNext ? last.meta.page + 1 : undefined);

export function useComments(blogId) {
  const { user } = useAuth();
  return useInfiniteQuery({
    queryKey: ["comments", blogId, idOf(user)],
    queryFn: ({ pageParam, signal }) =>
      api.get(`/blogs/${blogId}/comments`, { params: { page: pageParam, limit: 10 }, signal }).then(toCommentPage),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    enabled: Boolean(blogId),
  });
}

export function useReplies(commentId, enabled) {
  const { user } = useAuth();
  return useInfiniteQuery({
    queryKey: ["replies", commentId, idOf(user)],
    queryFn: ({ pageParam, signal }) =>
      api.get(`/comments/${commentId}/replies`, { params: { page: pageParam, limit: 10 }, signal }).then(toCommentPage),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    enabled: Boolean(commentId) && enabled,
  });
}

function changeCommentCount(queryClient, blogId, amount) {
  queryClient.setQueriesData({ queryKey: ["blogs", "detail"] }, (old) =>
    old && old.id === blogId ? { ...old, comments: Math.max(0, old.comments + amount) } : old
  );
}

export function useAddComment(blogId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ content, parentId }) =>
      api.post(`/blogs/${blogId}/comments`, parentId ? { content, parentId } : { content }),
    onSuccess: () => {
      changeCommentCount(queryClient, blogId, 1);
      queryClient.invalidateQueries({ queryKey: ["comments", blogId] });
      queryClient.invalidateQueries({ queryKey: ["replies"] });
    },
  });
}

export function useDeleteComment(blogId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId) => api.delete(`/comments/${commentId}`),
    onSuccess: () => {
      changeCommentCount(queryClient, blogId, -1);
      queryClient.invalidateQueries({ queryKey: ["comments", blogId] });
      queryClient.invalidateQueries({ queryKey: ["replies"] });
      toast.success("Comment deleted");
    },
    onError: (error) => toast.error(error.message || "Couldn't delete that comment."),
  });
}