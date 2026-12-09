import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { extractPermissionKeys } from "@/lib/admin";
import { extractItem, extractList, extractMeta, idOf } from "@/lib/normalize";
import { getRole } from "@/lib/user";
import { useAuth } from "@/hooks/useAuth";

// A page of things: { items, meta }
export function useAdminList(scope, path, params, normalize, ...listKeys) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["admin", scope, params, idOf(user)],
    queryFn: ({ signal }) =>
      api.get(path, { params, signal }).then((response) => {
        const items = extractList(response, ...listKeys).map(normalize).filter(Boolean);
        return { items, meta: extractMeta(response, items.length) };
      }),
    placeholderData: keepPreviousData,
  });
}

// One thing, tidied up
export function useAdminItem(scope, path, normalize, ...itemKeys) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["admin", scope, path, idOf(user)],
    queryFn: ({ signal }) => api.get(path, { signal }).then((response) => normalize(extractItem(response, ...itemKeys))),
  });
}

// The raw answer (totals, summaries, and so on)
export function useAdminData(scope, path, params, enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["admin", scope, path, params, idOf(user)],
    queryFn: ({ signal }) => api.get(path, { params, signal }).then((response) => response?.data ?? null),
    enabled,
  });
}

// Any change an admin makes. Use mutateAsync so a dialog can show the server's refusal.
export function useAdminAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ method, path, body }) => (method === "delete" ? api.delete(path, { body }) : api[method](path, body)),
    onSuccess: (_data, variables) => {
      for (const key of ["admin", "blogs", "users", "categories"]) queryClient.invalidateQueries({ queryKey: [key] });
      if (variables.success) toast.success(variables.success);
    },
  });
}

// What the logged-in admin may do. Super admins may do everything. This only hides screens:
// the server checks permissions on every request.
export function useAdminAccess() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["admin", "permissions", idOf(user)],
    queryFn: ({ signal }) => api.get("/admin/me/permissions", { signal }).then((response) => extractPermissionKeys(response?.data)),
    staleTime: 60_000,
  });
  const keys = query.data ?? [];
  const isSuper = getRole(user) === "super_admin";
  return {
    isLoading: query.isLoading,
    keys,
    // if the permission list can't be loaded, show the screens and let the server decide
    can: (permission) => isSuper || query.isError || keys.includes(permission),
  };
}