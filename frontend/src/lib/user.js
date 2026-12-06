export const ADMIN_ROLES = ["admin", "super_admin"];

export const getRole = (user) =>
  (typeof user?.role === "string" ? user.role : user?.role?.name) || "user";

export const displayName = (user) =>
  [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.username || "Reader";

export const getInitials = (user) => {
  const first = (user?.firstName || user?.username || "?")[0];
  const last = user?.lastName?.[0] || "";
  return (first + last).toUpperCase();
};

export const getAvatarUrl = (user) => {
  const avatar = user?.avatar ?? user?.profilePicture ?? user?.profileImage;
  return typeof avatar === "string" ? avatar : avatar?.url || null;
};