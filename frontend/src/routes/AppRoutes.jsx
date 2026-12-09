import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import PublicLayout from "@/layouts/PublicLayout";
import AuthLayout from "@/layouts/AuthLayout";
import DashboardLayout from "@/layouts/DashboardLayout";
import EditorLayout from "@/layouts/EditorLayout";
import RequireAuth from "@/components/routing/RequireAuth";
import RequireAdmin from "@/components/routing/RequireAdmin";
import GuestOnly from "@/components/routing/GuestOnly";
import PageLoader from "@/components/feedback/PageLoader";
import RequirePermission from "@/components/admin/RequirePermission";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import VerifyEmail from "@/pages/VerifyEmail";
import Appeal from "@/pages/Appeal";
import NotFound from "@/pages/NotFound";
import Placeholder from "@/pages/Placeholder";

import Search from "@/pages/Search";
import BlogDetail from "@/pages/BlogDetail";
import Profile from "@/pages/Profile";
import FollowList from "@/pages/FollowList";
import MyArticles from "@/pages/MyArticles";
import Write from "@/pages/Write";

import Bookmarks from "@/pages/dashboard/Bookmarks";
import History from "@/pages/dashboard/History";
import Notifications from "@/pages/dashboard/Notifications";
import Overview from "@/pages/dashboard/Overview";

// Settings pages
import SettingsLayout from "@/pages/settings/SettingsLayout";
import ProfileSettings from "@/pages/settings/ProfileSettings";
import PrivacySettings from "@/pages/settings/PrivacySettings";
import NotificationSettings from "@/pages/settings/NotificationSettings";
import LocationSettings from "@/pages/settings/LocationSettings";
import SecuritySettings from "@/pages/settings/SecuritySettings";
import AccountSettings from "@/pages/settings/AccountSettings";

// Lazy-loaded dashboard pages
const Analytics = lazy(() =>
  import("@/pages/dashboard/Analytics")
);

const ArticleAnalytics = lazy(() =>
  import("@/pages/dashboard/ArticleAnalytics")
);

// Lazy-loaded admin layout
const AdminLayout = lazy(() =>
  import("@/layouts/AdminLayout")
);

// Lazy-loaded admin pages — loaded only when opened
const AdminOverview = lazy(() => import("@/pages/admin/AdminOverview"));
const AdminUsers = lazy(() => import("@/pages/admin/AdminUsers"));
const AdminUserDetail = lazy(() => import("@/pages/admin/AdminUserDetail"));
const AdminPosts = lazy(() => import("@/pages/admin/AdminPosts"));
const AdminCategories = lazy(() => import("@/pages/admin/AdminCategories"));
const AdminReports = lazy(() => import("@/pages/admin/AdminReports"));
const AdminRoles = lazy(() => import("@/pages/admin/AdminRoles"));
const AdminActivity = lazy(() => import("@/pages/admin/AdminActivity"));
const AdminAudit = lazy(() => import("@/pages/admin/AdminAudit"));
const AdminLocations = lazy(() => import("@/pages/admin/AdminLocations"));
const AdminAnnouncements = lazy(() => import("@/pages/admin/AdminAnnouncements"));

function Lazy({ children }) {
  return (
    <Suspense fallback={<PageLoader />}>
      {children}
    </Suspense>
  );
}

function LazyAdminLayout() {
  return (
    <Suspense fallback={<PageLoader />}>
      <AdminLayout />
    </Suspense>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Guest-only authentication routes */}
      <Route element={<GuestOnly />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/forgot-password"
            element={<ForgotPassword />}
          />
        </Route>
      </Route>

      {/* Authentication routes accessible to everyone */}
      <Route element={<AuthLayout />}>
        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />
        <Route
          path="/verify-email"
          element={<VerifyEmail />}
        />
        <Route path="/appeal" element={<Appeal />} />
      </Route>

      {/* Public website */}
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="/search" element={<Search />} />
        <Route path="/blog/:slug" element={<BlogDetail />} />
        <Route path="/u/:username" element={<Profile />} />

        <Route
          path="/u/:username/followers"
          element={<FollowList kind="followers" />}
        />

        <Route
          path="/u/:username/following"
          element={<FollowList kind="following" />}
        />

        <Route
          path="/terms"
          element={
            <Placeholder
              title="Terms of Service"
              phase="Phase F8"
            />
          }
        />

        <Route
          path="/privacy-policy"
          element={
            <Placeholder
              title="Privacy Policy"
              phase="Phase F8"
            />
          }
        />

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Protected editor routes */}
      <Route element={<RequireAuth />}>
        <Route element={<EditorLayout />}>
          <Route path="/write" element={<Write />} />
          <Route path="/write/:id" element={<Write />} />
        </Route>
      </Route>

      {/* Personal dashboard */}
      <Route element={<RequireAuth />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Overview />} />

          <Route
            path="/dashboard/articles"
            element={<MyArticles />}
          />

          <Route
            path="/dashboard/analytics"
            element={
              <Lazy>
                <Analytics />
              </Lazy>
            }
          />

          <Route
            path="/dashboard/analytics/:id"
            element={
              <Lazy>
                <ArticleAnalytics />
              </Lazy>
            }
          />

          <Route
            path="/dashboard/bookmarks"
            element={<Bookmarks />}
          />

          <Route
            path="/dashboard/history"
            element={<History />}
          />

          <Route
            path="/dashboard/notifications"
            element={<Notifications />}
          />

          {/* Settings routes */}
          <Route
            path="/dashboard/settings"
            element={<SettingsLayout />}
          >
            <Route
              index
              element={<Navigate to="profile" replace />}
            />

            <Route
              path="profile"
              element={<ProfileSettings />}
            />

            <Route
              path="privacy"
              element={<PrivacySettings />}
            />

            <Route
              path="notifications"
              element={<NotificationSettings />}
            />

            <Route
              path="location"
              element={<LocationSettings />}
            />

            <Route
              path="security"
              element={<SecuritySettings />}
            />

            <Route
              path="account"
              element={<AccountSettings />}
            />
          </Route>
        </Route>
      </Route>

      {/* Admin area */}
      <Route element={<RequireAdmin />}>
        <Route element={<LazyAdminLayout />}>
          <Route path="/admin" element={<AdminOverview />} />
          <Route element={<RequirePermission permission="users:view" />}>
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/users/:id" element={<AdminUserDetail />} />
          </Route>
          <Route element={<RequirePermission permission="blogs:view_all" />}>
            <Route path="/admin/posts" element={<AdminPosts />} />
          </Route>
          <Route element={<RequirePermission permission="categories:manage" />}>
            <Route path="/admin/categories" element={<AdminCategories />} />
          </Route>
          <Route element={<RequirePermission permission="reports:view" />}>
            <Route path="/admin/reports" element={<AdminReports />} />
          </Route>
          <Route element={<RequirePermission permission="roles:manage" />}>
            <Route path="/admin/roles" element={<AdminRoles />} />
          </Route>
          <Route element={<RequirePermission permission="logs:view" />}>
            <Route path="/admin/activity" element={<AdminActivity />} />
          </Route>
          <Route element={<RequirePermission permission="audit:view" />}>
            <Route path="/admin/audit" element={<AdminAudit />} />
          </Route>
          <Route element={<RequirePermission permission="users:view_location" />}>
            <Route path="/admin/locations" element={<AdminLocations />} />
          </Route>
          <Route element={<RequirePermission permission="settings:manage" />}>
            <Route path="/admin/announcements" element={<AdminAnnouncements />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}