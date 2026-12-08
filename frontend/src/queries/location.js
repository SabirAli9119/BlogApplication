import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { extractList, idOf } from "@/lib/normalize";
import { normalizeLocation } from "@/lib/settings";
import { useAuth } from "@/hooks/useAuth";

export function useLocationStatus() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["location", "status", idOf(user)],
    queryFn: ({ signal }) => api.get("/location/status", { signal }).then((response) => response?.data ?? null),
  });
}

export function useLocationHistory() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["location", "history", idOf(user)],
    queryFn: ({ signal }) =>
      api.get("/location/history", { signal }).then((response) =>
        extractList(response, "locations", "history").map(normalizeLocation).filter(Boolean)
      ),
  });
}

function useRefreshLocation() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["location"] });
    queryClient.invalidateQueries({ queryKey: ["settings", "preferences"] });
  };
}

export function useSetLocationConsent() {
  const refresh = useRefreshLocation();
  return useMutation({
    mutationFn: ({ granted, deleteHistory }) =>
      api.post("/location/consent", { granted, ...(deleteHistory ? { deleteHistory: true } : {}) }),
    onSuccess: (_data, { granted }) => {
      refresh();
      toast.success(granted ? "Location saving is on" : "Location saving is off");
    },
    onError: (error) => toast.error(error.message || "Couldn't change that."),
  });
}

export function useUpdateLocation() {
  const refresh = useRefreshLocation();
  return useMutation({
    mutationFn: (body) => api.post("/location/update", body),
    onSuccess: () => {
      refresh();
      toast.success("Location saved");
    },
    onError: (error) => toast.error(error.message || "Couldn't save your location."),
  });
}

// with an id: delete one saved place; without: delete them all
export function useDeleteLocation() {
  const refresh = useRefreshLocation();
  return useMutation({
    mutationFn: (id) => (id ? api.delete(`/location/history/${id}`) : api.delete("/location/history")),
    onSuccess: () => {
      refresh();
      toast.success("Deleted");
    },
    onError: (error) => toast.error(error.message || "Couldn't delete that."),
  });
}