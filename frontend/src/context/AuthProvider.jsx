import { useCallback, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, ApiError, SESSION_EXPIRED_EVENT } from "@/lib/api";
import {
  AUTH_EVENT_KEY,
  ME_KEY,
  broadcastAuthEvent,
  fetchMe,
} from "@/lib/auth";
import { ADMIN_ROLES, getRole } from "@/lib/user";
import { AuthContext } from "./auth-context";

export default function AuthProvider({ children }) {
  const queryClient = useQueryClient();

  const {
    data: user = null,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ME_KEY,
    queryFn: fetchMe,
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: true, // notice a logout done in another tab
  });

  /* ----------------------------- Helpers ------------------------------ */

  // Forget everything private (drafts, notifications, …) but keep the auth entry
  const forgetPrivateData = useCallback(() => {
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== ME_KEY[0],
    });
    queryClient.setQueryData(ME_KEY, null);
  }, [queryClient]);

  /* ----------------------------- Actions ------------------------------ */

  const login = useCallback(
    async (identifier, password) => {
      await api.post("/auth/login", { identifier, password });

      // Load the profile from /auth/me so the shape is always the same
      const me = await queryClient.fetchQuery({
        queryKey: ME_KEY,
        queryFn: fetchMe,
        staleTime: 0,
      });

      if (!me) {
        throw new ApiError(
          "You were logged in, but your profile could not be loaded. Please try again.",
          { status: 500, code: "PROFILE_LOAD_FAILED" }
        );
      }

      broadcastAuthEvent("login");
      return me;
    },
    [queryClient]
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // cookies may already be gone; we still clear everything locally
    }
    broadcastAuthEvent("logout");
    forgetPrivateData();
  }, [forgetPrivateData]);

  /* ------------------------ Cross-tab / expiry ------------------------ */

  useEffect(() => {
    // api.js raises this when a refresh fails while we believed we were logged in
    const onExpired = () => {
      if (!queryClient.getQueryData(ME_KEY)) return;
      forgetPrivateData();
      toast.error("Your session has ended. Please log in again.");
    };

    // another tab logged in or out
    const onStorage = (event) => {
      if (event.key !== AUTH_EVENT_KEY || !event.newValue) return;

      let type;
      try {
        type = JSON.parse(event.newValue).type;
      } catch {
        return;
      }

      if (type === "logout") forgetPrivateData();
      if (type === "login") {
        queryClient.invalidateQueries({ queryKey: ME_KEY });
      }
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
      window.removeEventListener("storage", onStorage);
    };
  }, [queryClient, forgetPrivateData]);

  /* ------------------------------ Value ------------------------------- */

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isError,
      refetch,
      isAuthenticated: Boolean(user),
      isAdmin: ADMIN_ROLES.includes(getRole(user)),
      login,
      logout,
    }),
    [user, isLoading, isError, refetch, login, logout]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}