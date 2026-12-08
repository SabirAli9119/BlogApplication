import { Link } from "react-router-dom";
import { ArrowUp, Heart, PenLine } from "lucide-react";

import { APP_NAME } from "@/config/app";
import { cx } from "@/lib/utils";

const YEAR = new Date().getFullYear();

/* ---------------------------------- Data ---------------------------------- */

const PRIMARY_LINKS = [
  { to: "/", label: "Home" },
  { to: "/search", label: "Explore" },
  { to: "/write", label: "Write" },
];

const SECONDARY_LINKS = [
  { to: "/about", label: "About" },
  { to: "/privacy", label: "Privacy" },
  { to: "/terms", label: "Terms" },
];

/* -------------------------------- Back to top ----------------------------- */

function BackToTop() {
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Back to top"
      className={cx(
        "group flex size-9 shrink-0 items-center justify-center rounded-lg",
        "border border-stone-200 bg-white text-stone-600 shadow-sm",
        "transition-colors duration-150 motion-reduce:transition-none",
        "hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
        "dark:border-stone-800 dark:bg-stone-900 dark:text-stone-400",
        "dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300",
        "dark:focus-visible:ring-offset-stone-950",
      )}
    >
      <ArrowUp
        className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
        aria-hidden="true"
      />
    </button>
  );
}

/* --------------------------------- Footer --------------------------------- */

export default function Footer() {
  return (
    <footer
      className={cx(
        "mt-auto w-full border-t",
        "border-stone-200 bg-stone-50",
        "dark:border-stone-800 dark:bg-stone-950"
      )}
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Main row */}
        <div className="flex flex-col gap-8 py-10 sm:gap-10 sm:py-12 lg:flex-row lg:items-start lg:justify-between lg:gap-16">
          {/* Brand column */}
          <div className="flex max-w-sm flex-col items-center text-center sm:items-start sm:text-left">
            <Link
              to="/"
              aria-label={`${APP_NAME} home`}
              className={cx(
                "group flex items-center gap-2 rounded-md pr-2",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "dark:focus-visible:ring-offset-stone-950"
              )}
            >
              <span
                className={cx(
                  "flex size-8 shrink-0 items-center justify-center rounded-lg",
                  "bg-emerald-600 text-white",
                  "transition-transform duration-200 ease-out group-hover:scale-105",
                  "motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                )}
              >
                <PenLine className="size-[18px]" aria-hidden="true" />
              </span>

              <span className="truncate font-serif text-lg font-bold tracking-tight text-stone-900 dark:text-stone-50">
                {APP_NAME}
              </span>
            </Link>

            <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
              Stories, ideas, and perspectives worth sharing. A place for
              readers and writers to connect.
            </p>
          </div>

          {/* Link columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:gap-16">
            <nav aria-labelledby="footer-read-heading">
              <h2
                id="footer-read-heading"
                className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400"
              >
                Read
              </h2>
              <ul className="mt-4 space-y-2.5">
                {PRIMARY_LINKS.map(({ to, label }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className={cx(
                        "rounded text-sm text-stone-600 transition-colors duration-150 motion-reduce:transition-none",
                        "hover:text-emerald-700",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                        "dark:text-stone-400 dark:hover:text-emerald-400",
                        "dark:focus-visible:ring-offset-stone-950"
                      )}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-labelledby="footer-company-heading">
              <h2
                id="footer-company-heading"
                className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400"
              >
                Company
              </h2>
              <ul className="mt-4 space-y-2.5">
                {SECONDARY_LINKS.map(({ to, label }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className={cx(
                        "rounded text-sm text-stone-600 transition-colors duration-150 motion-reduce:transition-none",
                        "hover:text-emerald-700",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                        "dark:text-stone-400 dark:hover:text-emerald-400",
                        "dark:focus-visible:ring-offset-stone-950"
                      )}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        {/* Divider */}
        <div
          aria-hidden="true"
          className="h-px bg-stone-200 dark:bg-stone-800"
        />

        {/* Bottom row */}
        <div className="flex flex-col items-center justify-between gap-4 py-6 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-stone-500 dark:text-stone-400">
            © {YEAR} {APP_NAME}. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <p className="inline-flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
              Made with
              <Heart
                className="size-3.5 fill-rose-500 text-rose-500"
                aria-hidden="true"
              />
              <span className="sr-only">love</span>
              <span className="hidden sm:inline">for readers and writers.</span>
            </p>

            <BackToTop />
          </div>
        </div>
      </div>
    </footer>
  );
}