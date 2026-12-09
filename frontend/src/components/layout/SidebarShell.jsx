import { Suspense } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { LayoutGrid } from "lucide-react";
import { cx } from "@/lib/utils";
import PageLoader from "@/components/feedback/PageLoader";

export default function SidebarShell({ title, items }) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:py-8 lg:flex-row lg:gap-8 lg:px-6">
      {/* Sidebar / mobile tab bar */}
      <aside className="min-w-0 lg:w-64 lg:shrink-0">
        {/* Section heading (desktop only) */}
        <div className="mb-4 hidden px-3 lg:block">
          <div className="flex items-center gap-2">
            <span className="h-5 w-1 rounded-full bg-emerald-500" />
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-stone-500 dark:text-stone-400">
              {title}
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav
          aria-label={`${title} navigation`}
          className={cx(
            "flex gap-1 overflow-x-auto rounded-2xl border p-2",
            "border-stone-200/70 bg-white/80 shadow-sm",
            "scrollbar-none",
            "lg:flex-col lg:gap-1.5 lg:overflow-visible lg:p-2.5",
            "dark:border-stone-800/80 dark:bg-stone-900/80 dark:shadow-black/20"
          )}
        >
          {items.map(({ to, label, icon: Icon, end }, index) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              style={{ animationDelay: `${index * 45}ms` }}
              className={({ isActive }) =>
                cx(
                  "group relative flex shrink-0 items-center gap-2.5 overflow-hidden rounded-xl px-3 py-2.5 text-sm font-semibold outline-none",
                  "transition-colors duration-200 motion-reduce:transition-none",
                  "focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                  "dark:focus-visible:ring-offset-stone-950",
                  "lg:w-full",
                  isActive
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                    : "text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
                )
              }
            >
              {({ isActive }) => (
                <>
                  {/* Icon */}
                  <span
                    className={cx(
                      "relative flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 motion-reduce:transition-none",
                      isActive
                        ? "bg-white/15 text-white"
                        : "bg-stone-100 text-stone-500 group-hover:bg-stone-200 group-hover:text-stone-700 dark:bg-stone-800 dark:text-stone-400 dark:group-hover:bg-stone-700 dark:group-hover:text-stone-200"
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                  </span>

                  {/* Label */}
                  <span className="relative whitespace-nowrap">{label}</span>

                  {/* Desktop active dot */}
                  {isActive && (
                    <span className="relative ml-auto hidden size-1.5 rounded-full bg-white/90 lg:block" />
                  )}

                  {/* Mobile active underline */}
                  {isActive && (
                    <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-white/80 lg:hidden" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Decorative workspace card (desktop only) */}
        <div
          className={cx(
            "mt-5 hidden overflow-hidden rounded-2xl border p-4 lg:block",
            "border-stone-200 bg-gradient-to-br from-stone-50 via-white to-emerald-50/40",
            "dark:border-stone-800 dark:from-stone-900 dark:via-stone-900 dark:to-emerald-950/30"
          )}
        >
          <div className="mb-2 flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-md bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
              <LayoutGrid className="size-3.5" aria-hidden="true" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Your workspace
            </span>
          </div>

          <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-400">
            Everything you need, organized in one place.
          </p>

          <div className="mt-4 h-1 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
            <div className="h-full w-2/3 rounded-full bg-emerald-500" />
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-w-0 flex-1">
        <div className="animate-[sidebar-content-in_0.4s_ease-out] motion-reduce:animate-none">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      {/* Animations */}
      <style>{`
        @keyframes sidebar-content-in {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .animate-\\[sidebar-content-in_0\\.4s_ease-out\\] {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}