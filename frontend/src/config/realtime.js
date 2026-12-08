// The names of the socket events that carry a NEW notification.
// The first run of  npm run check:dashboard-ui  shows the real name; then keep only that one here.
export const NOTIFICATION_EVENTS = ["notification", "notification:new", "notifications:new", "notify"];

// Empty = connect to the same address as the website (the dev proxy forwards it)
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "";