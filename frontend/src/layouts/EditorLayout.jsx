import { Link, NavLink, Outlet } from "react-router-dom";
import { ArrowLeft, PenLine } from "lucide-react";

import SkipLink from "@/components/layout/SkipLink";
import UserMenu from "@/components/layout/UserMenu";
import { useAuth } from "@/hooks/useAuth";
import { APP_NAME } from "@/config/app";
import { cx } from "@/lib/utils";

/* ------------------------------ Header link ------------------------------- */

function EditorHeaderLink({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cx(
          "rounded-md px-2.5 py-1.5 text-sm font-medium whitespace-nowrap",
          "transition-colors duration-150 motion-reduce:transition-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
          "dark:focus-visible:ring-offset-stone-950",
          isActive
            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
            : "text-stone-600 hover:bg-stone-100 hover:text-stone-950 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
        )
      }
    >
      {children}
    </NavLink>
  );
}

/* ---------------------------------- Layout -------------------------------- */

export default function EditorLayout() {
  const { user } = useAuth();

  return (
    <div
      className={cx(
        "flex min-h-screen w-full flex-col overflow-x-hidden",
        "bg-stone-50 text-stone-900",
        "dark:bg-stone-950 dark:text-stone-100"
      )}
    >
      <SkipLink />

      {/* Editor header — sticky, but not the main app header */}
      <header
        className={cx(
          "sticky top-0 z-30 w-full border-b",
          "border-stone-200/80 bg-stone-50/95 backdrop-blur-md",
          "dark:border-stone-800/80 dark:bg-stone-950/95"
        )}
      >
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand */}
          <Link
            to="/"
            aria-label={`${APP_NAME} home`}
            className={cx(
              "group flex items-center gap-2 rounded-md",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
              "focus-visible:ring-offset-stone-50 dark:focus-visible:ring-offset-stone-950"
            )}
          >
            <span
              className={cx(
                "flex size-7 shrink-0 items-center justify-center rounded-md",
                "bg-emerald-600 text-white",
                "transition-transform duration-200 ease-out group-hover:scale-105",
                "motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              )}
            >
              <PenLine className="size-4" aria-hidden="true" />
            </span>

            <span className="truncate font-serif text-base font-bold tracking-tight text-stone-950 dark:text-stone-50">
              {APP_NAME}
            </span>
          </Link>

          {/* Right cluster */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <EditorHeaderLink to="/dashboard/articles">
              My articles
            </EditorHeaderLink>

            <Link
              to="/dashboard"
              className={cx(
                "hidden items-center gap-1 rounded-md px-2 py-1 text-xs font-medium sm:inline-flex",
                "text-stone-500 transition-colors hover:text-stone-950",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "focus-visible:ring-offset-stone-50 dark:focus-visible:ring-offset-stone-950",
                "dark:text-stone-400 dark:hover:text-stone-100",
                "motion-reduce:transition-none"
              )}
            >
              <ArrowLeft className="size-3" aria-hidden="true" />
              Dashboard
            </Link>

            {user && (
              <>
                <span
                  aria-hidden="true"
                  className="hidden h-5 w-px bg-stone-200 sm:block dark:bg-stone-800"
                />
                <UserMenu />
              </>
            )}
          </div>
        </div>
      </header>

      {/* Editor content */}
      <main
        id="main"
        aria-label="Editor"
        className="flex min-h-0 w-full flex-1 flex-col"
      >
        <Outlet />
      </main>
    </div>
  );
}