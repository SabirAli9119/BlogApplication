import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { extractList, extractMeta, idOf } from "@/lib/normalize";
import { normalizeNotification } from "@/lib/notifications";

const extractCount = (response) => {
  const data = response?.data;
  if (typeof data === "number") return data;
  return Number(data?.count ?? data?.unread ?? data?.unreadCount ?? data?.total ?? 0) || 0;
};

export function useUnreadCount() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["notifications", "unread-count", idOf(user)],
    queryFn: ({ signal }) => api.get("/notifications/unread-count", { signal }).then(extractCount),
    enabled: Boolean(user),
    staleTime: 15_000,
    refetchInterval: 60_000, // a safety net in case a live event is ever missed
    refetchOnWindowFocus: true,
  });
}

export function useNotifications(params, options = {}) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["notifications", "list", params, idOf(user)],
    queryFn: ({ signal }) =>
      api.get("/notifications", { params, signal }).then((response) => {
        const items = extractList(response, "notifications").map(normalizeNotification).filter(Boolean);
        return { items, meta: extractMeta(response, items.length) };
      }),
    enabled: Boolean(user),
    placeholderData: keepPreviousData,
    ...options,
  });
}

function useAfterChange() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["notifications"] });
}

const fail = (fallback) => (error) => toast.error(error.message || fallback);

export function useMarkRead() {
  const refresh = useAfterChange();
  return useMutation({
    mutationFn: (id) => api.patch(`/notifications/${id}/read`),
    onSuccess: refresh,
    onError: fail("Couldn't mark that as read."),
  });
}

export function useMarkAllRead() {
  const refresh = useAfterChange();
  return useMutation({
    mutationFn: () => api.post("/notifications/read-all", {}),
    onSuccess: () => {
      refresh();
      toast.success("All caught up");
    },
    onError: fail("Couldn't mark everything as read."),
  });
}

export function useDeleteNotification() {
  const refresh = useAfterChange();
  return useMutation({
    mutationFn: (id) => api.delete(`/notifications/${id}`),
    onSuccess: refresh,
    onError: fail("Couldn't delete that notification."),
  });
}

// scope is "read" (only the ones you've read) or "all"
export function useClearNotifications() {
  const refresh = useAfterChange();
  return useMutation({
    mutationFn: (scope) => api.delete("/notifications", { params: { scope } }),
    onSuccess: (_data, scope) => {
      refresh();
      toast.success(scope === "all" ? "Notifications cleared" : "Read notifications cleared");
    },
    onError: fail("Couldn't clear notifications."),
  });
}