import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { extractItem, extractList, extractMeta, idOf, normalizeProfile, unwrapPerson } from "@/lib/normalize";

// identifier = a username (or an id): the API accepts both
export function useProfile(identifier) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["users", "profile", identifier, idOf(user)],
    queryFn: ({ signal }) =>
      api.get(`/users/${encodeURIComponent(identifier)}`, { signal }).then((response) =>
        normalizeProfile(extractItem(response, "user", "profile"))
      ),
  });
}

// kind = "followers" or "following"
export function useFollowList(identifier, kind, page) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["users", "follows", identifier, kind, page, idOf(user)],
    queryFn: ({ signal }) =>
      api.get(`/users/${encodeURIComponent(identifier)}/${kind}`, { params: { page, limit: 20 }, signal }).then((response) => {
        const items = extractList(response, kind, "users").map((raw) => normalizeProfile(unwrapPerson(raw))).filter(Boolean);
        return { items, meta: extractMeta(response, items.length) };
      }),
    placeholderData: (previous) => previous,
  });
}