import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { extractList, extractMeta, idOf } from "@/lib/normalize";
import { normalizeActivity, normalizeLogin, normalizeSession } from "@/lib/settings";
import { useAuth } from "@/hooks/useAuth";

function listPage(response, normalize, ...keys) {
  const items = extractList(response, ...keys).map(normalize).filter(Boolean);
  return { items, meta: extractMeta(response, items.length) };
}

export function useSecurityOverview() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["security", "overview", idOf(user)],
    queryFn: ({ signal }) => api.get("/security/overview", { signal }).then((response) => response?.data ?? null),
  });
}

export function useSessions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["security", "sessions", idOf(user)],
    queryFn: ({ signal }) =>
      api.get("/security/sessions", { signal }).then((response) => listPage(response, normalizeSession, "sessions").items),
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete(`/security/sessions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["security"] });
      toast.success("Device signed out");
    },
    onError: (error) => toast.error(error.message || "Couldn't sign that device out."),
  });
}

export function useRevokeOthers() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post("/security/sessions/revoke-others"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["security"] });
      toast.success("Signed out of all other devices");
    },
    onError: (error) => toast.error(error.message || "Couldn't sign the other devices out."),
  });
}

export function useLoginHistory(page, suspiciousOnly) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["security", "logins", page, suspiciousOnly, idOf(user)],
    queryFn: ({ signal }) =>
      api
        .get("/security/login-history", { params: { page, limit: 8, ...(suspiciousOnly ? { suspicious: true } : {}) }, signal })
        .then((response) => listPage(response, normalizeLogin, "logins", "history")),
    placeholderData: keepPreviousData,
  });
}

export function useMarkNotMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.post(`/security/login-history/${id}/not-me`),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["security"] });
      toast.success(response?.message || "Thanks, we've recorded that this wasn't you.");
    },
    onError: (error) => toast.error(error.message || "Couldn't record that."),
  });
}

export function useSecurityActivity(page) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["security", "activity", page, idOf(user)],
    queryFn: ({ signal }) =>
      api
        .get("/security/activity", { params: { page, limit: 8 }, signal })
        .then((response) => listPage(response, normalizeActivity, "activity", "events")),
    placeholderData: keepPreviousData,
  });
}