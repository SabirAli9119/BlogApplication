import {
  Activity, Bell, Bookmark, FileText, Flag, History, KeyRound, LayoutDashboard,
  MapPin, Megaphone, Newspaper, ScrollText, Settings, Tags, TrendingUp, Users,
} from "lucide-react";

export const dashboardNav = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dashboard/articles", label: "My articles", icon: FileText },
  { to: "/dashboard/analytics", label: "Analytics", icon: TrendingUp },
  { to: "/dashboard/bookmarks", label: "Bookmarks", icon: Bookmark },
  { to: "/dashboard/history", label: "Reading history", icon: History },
  { to: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { to: "/dashboard/settings", label: "Settings", icon: Settings },
];

// export const adminNav = [
//   { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
//   { to: "/admin/users", label: "Users", icon: Users },
//   { to: "/admin/posts", label: "Posts", icon: Newspaper },
//   { to: "/admin/categories", label: "Categories", icon: Tags },
//   { to: "/admin/reports", label: "Reports & appeals", icon: Flag },
//   { to: "/admin/roles", label: "Roles & permissions", icon: KeyRound },
//   { to: "/admin/activity", label: "Activity & logins", icon: Activity },
//   { to: "/admin/audit", label: "Audit log", icon: ScrollText },
//   { to: "/admin/locations", label: "Locations", icon: MapPin },
//   { to: "/admin/announcements", label: "Announcements", icon: Megaphone },
// ];



export const adminNav = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Users", icon: Users, permission: "users:view" },
  { to: "/admin/posts", label: "Posts", icon: Newspaper, permission: "blogs:view_all" },
  { to: "/admin/categories", label: "Categories", icon: Tags, permission: "categories:manage" },
  { to: "/admin/reports", label: "Reports & appeals", icon: Flag, permission: "reports:view" },
  { to: "/admin/roles", label: "Roles & permissions", icon: KeyRound, permission: "roles:manage" },
  { to: "/admin/activity", label: "Activity & logins", icon: Activity, permission: "logs:view" },
  { to: "/admin/audit", label: "Audit log", icon: ScrollText, permission: "audit:view" },
  { to: "/admin/locations", label: "Locations", icon: MapPin, permission: "users:view_location" },
  { to: "/admin/announcements", label: "Announcements", icon: Megaphone, permission: "settings:manage" },
];