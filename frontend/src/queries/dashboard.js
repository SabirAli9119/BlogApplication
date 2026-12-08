import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { idOf } from "@/lib/normalize";

const answer = (response) => response?.data ?? null;

export function useOverview() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["dashboard", "overview", idOf(user)],
    queryFn: ({ signal }) => api.get("/dashboard/overview", { signal }).then(answer),
    staleTime: 60_000,
  });
}

export function useAnalytics(range) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["dashboard", "analytics", range, idOf(user)],
    queryFn: ({ signal }) => api.get("/dashboard/analytics", { params: { range }, signal }).then(answer),
    staleTime: 60_000,
  });
}

export function useArticleAnalytics(id, range) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["dashboard", "article", id, range, idOf(user)],
    queryFn: ({ signal }) =>
      api.get(`/dashboard/articles/${id}/analytics`, { params: { range }, signal }).then(answer),
    enabled: Boolean(id),
    staleTime: 60_000,
  });
}