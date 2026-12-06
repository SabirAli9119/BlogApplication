import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";

import PublicLayout from "@/layouts/PublicLayout";
import AuthLayout from "@/layouts/AuthLayout";
import DashboardLayout from "@/layouts/DashboardLayout";
import RequireAuth from "@/components/routing/RequireAuth";
import RequireAdmin from "@/components/routing/RequireAdmin";
import GuestOnly from "@/components/routing/GuestOnly";
import PageLoader from "@/components/feedback/PageLoader";

import Home from "@/pages/Home";
import Login from "@/pages/Login";
import NotFound from "@/pages/NotFound";
import Placeholder from "@/pages/Placeholder";

// Admin code is downloaded only when an admin opens the admin area
const AdminLayout = lazy(() => import("@/layouts/AdminLayout"));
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
      {/* Login and sign-up: logged-in people are sent onward */}
      <Route element={<GuestOnly />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Placeholder title="Create your account" phase="Phase F2" />} />
          <Route path="/forgot-password" element={<Placeholder title="Forgot your password?" phase="Phase F2" />} />
        </Route>
      </Route>

      {/* Links from emails work whether or not you are logged in */}
      <Route element={<AuthLayout />}>
        <Route path="/reset-password" element={<Placeholder title="Choose a new password" phase="Phase F2" />} />
        <Route path="/verify-email" element={<Placeholder title="Verify your email" phase="Phase F2" />} />
        <Route path="/appeal" element={<Placeholder title="Appeal a decision" phase="Phase F2" />} />
      </Route>

      {/* Public site (with a few pages that need a login) */}
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="/search" element={<Placeholder title="Explore stories" phase="Phase F3" />} />
        <Route path="/blog/:slug" element={<Placeholder title="Article" phase="Phase F3" />} />
        <Route path="/u/:username" element={<Placeholder title="Profile" phase="Phase F3" />} />

        <Route element={<RequireAuth />}>
          <Route path="/write" element={<Placeholder title="Write a story" phase="Phase F4" />} />
          <Route path="/write/:id" element={<Placeholder title="Edit your story" phase="Phase F4" />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Personal dashboard */}
      <Route element={<RequireAuth />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Placeholder title="Dashboard" phase="Phase F5" />} />
          <Route path="/dashboard/articles" element={<Placeholder title="My articles" phase="Phase F4" />} />
          <Route path="/dashboard/analytics" element={<Placeholder title="Analytics" phase="Phase F5" />} />
          <Route path="/dashboard/bookmarks" element={<Placeholder title="Bookmarks" phase="Phase F5" />} />
          <Route path="/dashboard/history" element={<Placeholder title="Reading history" phase="Phase F5" />} />
          <Route path="/dashboard/notifications" element={<Placeholder title="Notifications" phase="Phase F5" />} />
          <Route path="/dashboard/settings" element={<Placeholder title="Settings" phase="Phase F6" />} />
        </Route>
      </Route>

      {/* Admin area */}
      <Route element={<RequireAdmin />}>
        <Route element={<LazyAdminLayout />}>
          <Route path="/admin" element={<Placeholder title="Admin overview" phase="Phase F7" />} />
          <Route path="/admin/users" element={<Placeholder title="Users" phase="Phase F7" />} />
          <Route path="/admin/users/:id" element={<Placeholder title="User details" phase="Phase F7" />} />
          <Route path="/admin/posts" element={<Placeholder title="Posts" phase="Phase F7" />} />
          <Route path="/admin/categories" element={<Placeholder title="Categories" phase="Phase F7" />} />
          <Route path="/admin/reports" element={<Placeholder title="Reports & appeals" phase="Phase F7" />} />
          <Route path="/admin/roles" element={<Placeholder title="Roles & permissions" phase="Phase F7" />} />
          <Route path="/admin/activity" element={<Placeholder title="Activity & logins" phase="Phase F7" />} />
          <Route path="/admin/audit" element={<Placeholder title="Audit log" phase="Phase F7" />} />
          <Route path="/admin/locations" element={<Placeholder title="Locations" phase="Phase F7" />} />
          <Route path="/admin/announcements" element={<Placeholder title="Announcements" phase="Phase F7" />} />
        </Route>
      </Route>
    </Routes>
  );
}