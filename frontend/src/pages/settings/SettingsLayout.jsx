import { NavLink, Outlet } from "react-router-dom";

import { cx } from "@/lib/utils";

/* ---------------------------------- Tabs ---------------------------------- */

const TABS = [
  ["profile", "Profile"],
  ["privacy", "Privacy"],
  ["notifications", "Notifications"],
  ["location", "Location"],
  ["security", "Security"],
  ["account", "Account"],
];

/* ------------------------------ Settings layout --------------------------- */

export default function SettingsLayout() {
  return (
    <div>
      {/* Page header */}
      <h1 className="font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
        Settings
      </h1>
      <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
        Manage your profile, privacy, and account preferences.
      </p>

      {/* Section tabs */}
      <nav
        aria-label="Settings sections"
        className={cx(
          "-mx-4 mt-4 flex gap-1 overflow-x-auto border-b px-4",
          "border-stone-200 scrollbar-none",
          "dark:border-stone-800",
          "lg:mx-0 lg:px-0"
        )}
      >
        {TABS.map(([path, label]) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              cx(
                "-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium",
                "transition-colors duration-150 motion-reduce:transition-none",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "dark:focus-visible:ring-offset-stone-950",
                isActive
                  ? "border-emerald-600 text-emerald-700 dark:border-emerald-400 dark:text-emerald-400"
                  : "border-transparent text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
              )
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Section content */}
      <div className="mt-6 max-w-3xl space-y-6">
        <Outlet />
      </div>
    </div>
  );
}