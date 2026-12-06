import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useDebounce } from "./useDebounce";

const MIN_LENGTH = 3;

// Returns { state: "idle" | "checking" | "available" | "unavailable" | "unknown", reason? }
export function useUsernameCheck(username) {
  const trimmed = username.trim();
  const debounced = useDebounce(trimmed, 500);

  const query = useQuery({
    queryKey: ["username-available", debounced],
    queryFn: ({ signal }) => api.get("/auth/username-available", { params: { username: debounced }, signal }),
    enabled: debounced.length >= MIN_LENGTH,
    staleTime: 30_000,
    retry: false,
  });

  if (trimmed.length < MIN_LENGTH) return { state: "idle" };
  if (trimmed !== debounced || query.isFetching) return { state: "checking" };

  if (query.isError) {
    // 422 = the server says the format is not allowed; anything else = we just couldn't check
    return query.error.status === 422
      ? { state: "unavailable", reason: query.error.message }
      : { state: "unknown" };
  }

  const data = query.data?.data;
  const available = typeof data === "boolean" ? data : (data?.available ?? data?.isAvailable);
  if (available === true) return { state: "available" };
  if (available === false) {
    return { state: "unavailable", reason: data?.reason ?? data?.message ?? query.data?.message };
  }
  return { state: "unknown" };
}