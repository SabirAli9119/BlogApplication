import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { ME_KEY } from "@/lib/auth";
import { idOf } from "@/lib/normalize";
import { normalizeNotification, notificationLink } from "@/lib/notifications";
import { NOTIFICATION_EVENTS, SOCKET_URL } from "@/config/realtime";
import { useAuth } from "./useAuth";

export function useNotificationSocket() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const userId = idOf(user);

  useEffect(() => {
    if (!userId) return undefined;

    // cookies carry the login; the dev proxy forwards /socket.io to the backend
    const options = { withCredentials: true };
    const socket = SOCKET_URL ? io(SOCKET_URL, options) : io(options);
    const seen = new Set();

    const onNotification = (payload) => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });

      const notification = normalizeNotification(payload?.notification ?? payload);
      if (!notification?.message) return;
      if (notification.id) {
        if (seen.has(notification.id)) return;
        seen.add(notification.id);
      }

      const to = notificationLink(notification);
      const show = /security|login|password|session/i.test(notification.type) ? toast.warning : toast;
      show(notification.message, to ? { action: { label: "View", onClick: () => navigate(to) } } : undefined);
    };

    NOTIFICATION_EVENTS.forEach((name) => socket.on(name, onNotification));

    // The access cookie lasts 15 minutes. Asking "who am I?" renews it quietly,
    // and the next reconnect attempt then succeeds.
    socket.on("connect_error", () => {
      api.get("/auth/me").catch(() => {});
    });

    // The server ends the socket when the session is revoked or expires; reconnect only if we are still logged in
    socket.on("disconnect", (reason) => {
      if (reason !== "io server disconnect") return;
      queryClient.invalidateQueries({ queryKey: ME_KEY });
      api
        .get("/auth/me")
        .then(() => socket.connect())
        .catch(() => {});
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [userId, queryClient, navigate]);
}