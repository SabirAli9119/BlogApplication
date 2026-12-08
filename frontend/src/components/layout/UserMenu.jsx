import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  LayoutDashboard,
  FileText,
  Bookmark,
  Settings,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/hooks/useAuth";
import Avatar from "@/components/ui/Avatar";
import { displayName } from "@/lib/user";
import { cx } from "@/lib/utils";

/* -------------------------------- Menu link ------------------------------- */

function MenuLink({ to, onClick, icon: Icon, children }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      role="menuitem"
      className={cx(
        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium",
        "text-stone-700 transition-colors duration-150 motion-reduce:transition-none",
        "hover:bg-stone-100 hover:text-stone-950",
        "focus-visible:outline-none focus-visible:bg-stone-100 focus-visible:text-stone-950",
        "dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-stone-100 dark:focus-visible:bg-stone-800 dark:focus-visible:text-stone-100"
      )}
    >
      {Icon && (
        <Icon
          aria-hidden="true"
          className="size-4 shrink-0 text-stone-500 dark:text-stone-400"
        />
      )}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </Link>
  );
}

/* -------------------------------- User menu ------------------------------- */

export default function UserMenu() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  /* ---------------------- Close on outside / Escape ---------------------- */

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  /* -------------------------------- Actions ------------------------------ */

  const close = () => setOpen(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    close();
    setLoggingOut(true);

    try {
      await logout();
      toast.success("You have been logged out.");
      navigate("/");
    } catch (error) {
      toast.error(error?.message || "Couldn't log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  const name = displayName(user);

  /* -------------------------------- Render ------------------------------- */

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="user-menu"
        aria-haspopup="menu"
        aria-label={`Account menu for ${name}`}
        className={cx(
          "flex items-center gap-1 rounded-full p-0.5 pr-1",
          "transition-colors duration-150 motion-reduce:transition-none",
          "hover:bg-stone-100 dark:hover:bg-stone-800",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
          "dark:focus-visible:ring-offset-stone-950",
          open && "bg-stone-100 dark:bg-stone-800"
        )}
      >
        <Avatar user={user} size="sm" />
        <ChevronDown
          aria-hidden="true"
          className={cx(
            "size-4 text-stone-500 transition-transform duration-200 motion-reduce:transition-none dark:text-stone-400",
            open && "rotate-180"
          )}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          id="user-menu"
          role="menu"
          aria-label="Account options"
          className={cx(
            "absolute right-0 z-50 mt-2 w-[min(16rem,calc(100vw-2rem))] rounded-xl border p-1 shadow-lg",
            "border-stone-200 bg-white",
            "dark:border-stone-800 dark:bg-stone-900 dark:shadow-black/40"
          )}
        >
          {/* Profile header */}
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-stone-900 dark:text-stone-50">
              {name}
            </p>
            {user?.username && (
              <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                @{user.username}
              </p>
            )}
            {isAdmin && (
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
                <ShieldCheck className="size-3" aria-hidden="true" />
                Admin
              </span>
            )}
          </div>

          <div
            aria-hidden="true"
            className="my-1 h-px bg-stone-100 dark:bg-stone-800"
          />

          {/* Nav items */}
          <MenuLink to="/dashboard" onClick={close} icon={LayoutDashboard}>
            Dashboard
          </MenuLink>
          <MenuLink to="/dashboard/articles" onClick={close} icon={FileText}>
            My articles
          </MenuLink>
          <MenuLink to="/dashboard/bookmarks" onClick={close} icon={Bookmark}>
            Bookmarks
          </MenuLink>
          <MenuLink to="/dashboard/settings" onClick={close} icon={Settings}>
            Settings
          </MenuLink>

          {isAdmin && (
            <MenuLink to="/admin" onClick={close} icon={ShieldCheck}>
              Admin area
            </MenuLink>
          )}

          <div
            aria-hidden="true"
            className="my-1 h-px bg-stone-100 dark:bg-stone-800"
          />

          {/* Logout */}
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            disabled={loggingOut}
            className={cx(
              "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium",
              "text-rose-600 transition-colors duration-150 motion-reduce:transition-none",
              "hover:bg-rose-50 hover:text-rose-700",
              "focus-visible:outline-none focus-visible:bg-rose-50 focus-visible:text-rose-700",
              "disabled:cursor-not-allowed disabled:opacity-60",
              "dark:text-rose-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300 dark:focus-visible:bg-rose-500/10 dark:focus-visible:text-rose-300"
            )}
          >
            <LogOut aria-hidden="true" className="size-4 shrink-0" />
            <span className="flex-1">
              {loggingOut ? "Logging out…" : "Log out"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}