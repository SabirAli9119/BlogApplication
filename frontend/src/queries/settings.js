import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { ME_KEY } from "@/lib/auth";
import { idOf } from "@/lib/normalize";
import { isPlainObject, setIn } from "@/lib/settings";
import { useAuth } from "@/hooks/useAuth";
import { SEND_WHOLE_GROUP } from "@/config/preferences";

export function usePreferencesKey() {
  const { user } = useAuth();
  return ["settings", "preferences", idOf(user)];
}

export function usePreferences() {
  const key = usePreferencesKey();
  return useQuery({
    queryKey: key,
    queryFn: ({ signal }) =>
      api.get("/privacy/preferences", { signal }).then((response) => {
        const data = response?.data;
        if (isPlainObject(data?.preferences)) return data.preferences;
        return isPlainObject(data) ? data : {};
      }),
    staleTime: 30_000,
  });
}

// Saves one change straight away; if the server refuses, the switch jumps back
export function useUpdatePreferences() {
  const queryClient = useQueryClient();
  const key = usePreferencesKey();

  return useMutation({
    mutationFn: ({ group, path, value }) => {
      const current = queryClient.getQueryData(key)?.[group] ?? {};
      const body = SEND_WHOLE_GROUP ? { [group]: setIn(current, path, value) } : { [group]: setIn({}, path, value) };
      return api.put("/privacy/preferences", body);
    },
    onMutate: async ({ group, path, value }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      queryClient.setQueryData(key, (old) => (old ? { ...old, [group]: setIn(old[group] ?? {}, path, value) } : old));
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      toast.error(error.message || "Couldn't save that setting.");
    },
  });
}

function useRefreshProfile() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ME_KEY });
    queryClient.invalidateQueries({ queryKey: ["users"] });
  };
}

export function useUpdateProfile() {
  const refresh = useRefreshProfile();
  return useMutation({
    mutationFn: (payload) => api.put("/users/profile", payload),
    onSuccess: () => {
      refresh();
      toast.success("Profile updated");
    },
  });
}

export function useUploadAvatar() {
  const refresh = useRefreshProfile();
  return useMutation({
    mutationFn: (file) => {
      const form = new FormData();
      form.append("avatar", file);
      return api.put("/users/profile/avatar", form);
    },
    onSuccess: () => {
      refresh();
      toast.success("Profile picture updated");
    },
    onError: (error) => toast.error(error.message || "Couldn't upload that picture."),
  });
}

export function useRemoveAvatar() {
  const refresh = useRefreshProfile();
  return useMutation({
    mutationFn: () => api.delete("/users/profile/avatar"),
    onSuccess: () => {
      refresh();
      toast.success("Profile picture removed");
    },
    onError: (error) => toast.error(error.message || "Couldn't remove your picture."),
  });
}

export function useUploadProfileCover() {
  const refresh = useRefreshProfile();
  return useMutation({
    mutationFn: (file) => {
      const form = new FormData();
      form.append("coverPicture", file);
      return api.put("/users/profile/cover", form);
    },
    onSuccess: () => {
      refresh();
      toast.success("Cover picture updated");
    },
    onError: (error) => toast.error(error.message || "Couldn't upload that picture."),
  });
}

export const useChangePassword = () =>
  useMutation({ mutationFn: (values) => api.put("/users/password", values) });

export const useDeleteAccount = () =>
  useMutation({ mutationFn: (password) => api.delete("/users/account", { body: { password } }) });