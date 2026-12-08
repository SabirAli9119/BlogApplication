import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, PenLine, Search, X } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import Button from "@/components/ui/Button";
import UserMenu from "./UserMenu";
import NotificationBell from "@/components/notifications/NotificationBell";
import { APP_NAME } from "@/config/app";
import { cx } from "@/lib/utils";

/* ---------------------------------- Data ---------------------------------- */

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/search", label: "Explore" },
];

const focusRing = cx(
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
  "dark:focus-visible:ring-offset-stone-950"
);

const navLinkClass = ({ isActive }) =>
  cx(
    "relative z-10 flex items-center rounded-md px-3 py-1.5 text-sm font-medium",
    "transition-colors duration-150 motion-reduce:transition-none",
    focusRing,
    isActive
      ? "text-stone-950 dark:text-stone-50"
      : "text-stone-600 hover:text-stone-950 dark:text-stone-400 dark:hover:text-stone-100"
  );

/* ------------------------------- Search field ----------------------------- */

function SearchField({ inputId, className, onDone }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  const submit = (event) => {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
    setQuery("");
    inputRef.current?.blur();
    onDone?.();
  };

  // ⌘K / Ctrl+K focuses the header search from anywhere on the page
  useEffect(() => {
    const onKey = (event) => {
      const isCmdK = (event.metaKey || event.ctrlKey) && event.key === "k";
      if (!isCmdK) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form role="search" onSubmit={submit} className={cx("relative", className)}>
      <label htmlFor={inputId} className="sr-only">
        Search stories
      </label>

      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400 dark:text-stone-500"
      />

      <input
        ref={inputRef}
        id={inputId}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search stories"
        className={cx(
          "h-9 w-full rounded-lg border border-stone-200 bg-stone-50 pl-9 pr-14 text-sm",
          "text-stone-900 placeholder:text-stone-400",
          "outline-none transition-colors duration-150 motion-reduce:transition-none",
          "hover:border-stone-300 hover:bg-white",
          "focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20",
          "dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100 dark:placeholder:text-stone-500",
          "dark:hover:border-stone-700 dark:hover:bg-stone-900",
          "dark:focus:border-emerald-500 dark:focus:bg-stone-900"
        )}
      />

      <kbd
        aria-hidden="true"
        className={cx(
          "pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 items-center gap-0.5",
          "rounded border border-stone-200 bg-white px-1.5 py-0.5",
          "font-sans text-[10px] font-medium text-stone-500 lg:flex",
          "dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400"
        )}
      >
        ⌘K
      </kbd>
    </form>
  );
}

/* ------------------------------ Mobile drawer ----------------------------- */

function MobileDrawer({ open, onClose, user, isLoading }) {
  const id = useId();
  const panelId = `mobile-nav-${id}`;

  useEffect(() => {
    if (!open) return;

    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cx(
          "fixed inset-0 z-40 bg-stone-950/25 backdrop-blur-sm md:hidden",
          "transition-opacity duration-200 motion-reduce:transition-none",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />

      {/* Panel */}
      <div
        id={panelId}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        inert={open ? undefined : ""}
        className={cx(
          "fixed inset-x-0 top-[68px] z-50 mx-3 rounded-xl border border-stone-200 bg-white p-4 shadow-xl md:hidden",
          "dark:border-stone-800 dark:bg-stone-900",
          "transition-all duration-200 ease-out motion-reduce:transition-none",
          open
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-2 opacity-0"
        )}
      >
        <SearchField inputId={`mobile-search-${id}`} onDone={onClose} />

        <nav aria-label="Mobile" className="mt-4 flex flex-col">
          {LINKS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                cx(
                  "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium",
                  "transition-colors duration-150 motion-reduce:transition-none",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                  "dark:focus-visible:ring-offset-stone-950",
                  isActive
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300"
                    : "text-stone-700 hover:bg-stone-50 dark:text-stone-300 dark:hover:bg-stone-800/60"
                )
              }
            >
              {label}
            </NavLink>
          ))}

          <div
            className="my-2 h-px bg-stone-200 dark:bg-stone-800"
            aria-hidden="true"
          />

          {user ? (
            <NavLink
              to="/write"
              onClick={onClose}
              className={({ isActive }) =>
                cx(
                  "flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium",
                  "transition-colors duration-150 motion-reduce:transition-none",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                  "dark:focus-visible:ring-offset-stone-950",
                  isActive
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300"
                    : "text-stone-700 hover:bg-stone-50 dark:text-stone-300 dark:hover:bg-stone-800/60"
                )
              }
            >
              <PenLine className="size-4" aria-hidden="true" />
              Write a story
            </NavLink>
          ) : (
            !isLoading && (
              <>
                <Link
                  to="/login"
                  onClick={onClose}
                  className={cx(
                    "flex items-center rounded-lg px-3 py-2.5 text-sm font-medium",
                    "text-stone-700 transition-colors hover:bg-stone-50",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                    "dark:text-stone-300 dark:hover:bg-stone-800/60",
                    "dark:focus-visible:ring-offset-stone-950",
                    "motion-reduce:transition-none"
                  )}
                >
                  Log in
                </Link>

                <Link
                  to="/register"
                  onClick={onClose}
                  className={cx(
                    "mt-1 flex items-center justify-center rounded-lg bg-emerald-600 px-3 py-2.5",
                    "text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                    "dark:bg-emerald-500 dark:hover:bg-emerald-600 dark:focus-visible:ring-offset-stone-950",
                    "motion-reduce:transition-none"
                  )}
                >
                  Get started
                </Link>
              </>
            )
          )}
        </nav>
      </div>
    </>
  );
}

/* ------------------------------ Active pill ------------------------------- */

/**
 * A single sliding pill that animates between desktop nav items.
 * Measures the active NavLink's bounds and moves a shared indicator to match.
 * Motion is opacity/transform only — no layout thrash.
 */
function ActiveIndicator({ containerRef }) {
  const location = useLocation();
  const [style, setStyle] = useState({ opacity: 0, left: 0, width: 0 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const active = container.querySelector("[data-nav-active='true']");
    if (!active) {
      setStyle((s) => ({ ...s, opacity: 0 }));
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();

    setStyle({
      opacity: 1,
      left: activeRect.left - containerRect.left,
      width: activeRect.width,
    });
  }, [location.pathname, containerRef]);

  return (
    <span
      aria-hidden="true"
      className={cx(
        "pointer-events-none absolute inset-y-0 my-auto h-8 rounded-md bg-emerald-50 dark:bg-emerald-500/15",
        "transition-[left,width,opacity] duration-250 ease-out",
        "motion-reduce:transition-none"
      )}
      style={style}
    />
  );
}

/* --------------------------------- Header --------------------------------- */

export default function Header() {
  const { user, isLoading } = useAuth();
  const [open, setOpen] = useState(false);
  const navRef = useRef(null);

  const closeMenu = useCallback(() => setOpen(false), []);

  // Close the drawer if the viewport grows to desktop
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (event) => {
      if (event.matches) setOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <header
      className={cx(
        "sticky top-0 z-40 w-full border-b",
        "border-stone-200/80 bg-stone-50/95 backdrop-blur-md",
        "dark:border-stone-800/80 dark:bg-stone-950/95"
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-4 sm:gap-3 lg:px-6">
        {/* Brand */}
        <Link
          to="/"
          onClick={closeMenu}
          aria-label={`${APP_NAME} home`}
          className={cx(
            "group flex shrink-0 items-center gap-2 rounded-md pr-2",
            focusRing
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

          <span className="truncate font-serif text-lg font-bold tracking-tight text-stone-950 dark:text-stone-50">
            {APP_NAME}
          </span>
        </Link>

        {/* Desktop nav with sliding indicator */}
        <nav
          ref={navRef}
          aria-label="Main"
          className="relative ml-2 hidden items-center gap-0.5 md:flex"
        >
          <ActiveIndicator containerRef={navRef} />

          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={navLinkClass}
            >
              {({ isActive }) => (
                <span data-nav-active={isActive}>{link.label}</span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Spacer pushes search + actions to the right */}
        <div className="flex-1" />

        {/* Desktop search */}
        <SearchField
          inputId="header-search"
          className="hidden w-56 lg:block xl:w-64"
        />

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          {isLoading ? (
            <div
              aria-hidden="true"
              className="h-8 w-24 animate-pulse rounded-md bg-stone-100 motion-reduce:animate-none dark:bg-stone-800"
            />
          ) : user ? (
            <>
              <Link
                to="/write"
                className={cx(
                  "hidden items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium sm:inline-flex",
                  "text-stone-700 transition-colors duration-150 hover:bg-stone-100 hover:text-stone-950",
                  focusRing,
                  "dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-stone-100",
                  "motion-reduce:transition-none"
                )}
              >
                <PenLine className="size-4" aria-hidden="true" />
                Write
              </Link>

              <NotificationBell />
              <UserMenu />
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={cx(
                  "hidden rounded-md px-3 py-1.5 text-sm font-medium text-stone-700 sm:inline-flex",
                  "transition-colors duration-150 hover:bg-stone-100 hover:text-stone-950",
                  focusRing,
                  "dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-stone-100",
                  "motion-reduce:transition-none"
                )}
              >
                Log in
              </Link>

              <Link
                to="/register"
                className={cx(
                  "hidden items-center rounded-md bg-emerald-600 px-3.5 py-1.5 text-sm font-semibold text-white sm:inline-flex",
                  "shadow-sm transition-colors duration-150 hover:bg-emerald-700",
                  focusRing,
                  "dark:bg-emerald-500 dark:hover:bg-emerald-600",
                  "motion-reduce:transition-none"
                )}
              >
                Get started
              </Link>
            </>
          )}

          {/* Mobile toggle */}
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            className={cx(
              "flex size-9 items-center justify-center rounded-md text-stone-700 md:hidden",
              "transition-colors duration-150 hover:bg-stone-100 hover:text-stone-950",
              focusRing,
              "dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-stone-100",
              "motion-reduce:transition-none"
            )}
          >
            {open ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <MobileDrawer
        open={open}
        onClose={closeMenu}
        user={user}
        isLoading={isLoading}
      />
    </header>
  );
}