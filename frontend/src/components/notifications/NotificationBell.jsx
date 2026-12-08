import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";

import {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
} from "@/queries/notifications";
import Skeleton from "@/components/ui/Skeleton";
import NotificationItem from "./NotificationItem";
import { cx } from "@/lib/utils";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  const unread = useUnreadCount();
  const list = useNotifications({ page: 1, limit: 6 }, { enabled: open });
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();

  const count = unread.data ?? 0;
  const items = list.data?.items ?? [];

  /* ------------------------- Close on outside / Esc ---------------------- */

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

  /* ------------------------------- Handlers ------------------------------ */

  const onOpenItem = (notification) => {
    if (!notification.read) markRead.mutate(notification.id);
    setOpen(false);
  };

  /* -------------------------------- Render ------------------------------- */

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="notification-panel"
        aria-haspopup="dialog"
        aria-label={
          count > 0 ? `Notifications, ${count} unread` : "Notifications"
        }
        className={cx(
          "relative flex size-9 items-center justify-center rounded-full",
          "text-stone-700 transition-colors duration-150 motion-reduce:transition-none",
          "hover:bg-stone-100 hover:text-stone-900",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
          "dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-stone-100",
          "dark:focus-visible:ring-offset-stone-950",
          open && "bg-stone-100 text-stone-900 dark:bg-stone-800 dark:text-stone-100"
        )}
      >
        <Bell aria-hidden="true" className="size-5" />

        {count > 0 && (
          <span
            aria-hidden="true"
            className={cx(
              "absolute -right-0.5 -top-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full px-1",
              "bg-rose-600 text-[10px] font-semibold text-white",
              "ring-2 ring-white dark:ring-stone-900"
            )}
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {/* Panel */}
      {open && (
        <div
          id="notification-panel"
          role="dialog"
          aria-label="Notifications"
          className={cx(
            "absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border shadow-lg",
            "border-stone-200 bg-white",
            "dark:border-stone-800 dark:bg-stone-900 dark:shadow-black/40"
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-stone-100 px-4 py-3 dark:border-stone-800">
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-50">
              Notifications
            </h2>

            <button
              type="button"
              onClick={() => markAll.mutate()}
              disabled={count === 0 || markAll.isPending}
              className={cx(
                "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium",
                "text-emerald-700 transition-colors hover:bg-emerald-50",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "disabled:pointer-events-none disabled:text-stone-400 disabled:opacity-70",
                "dark:text-emerald-400 dark:hover:bg-emerald-500/10 dark:disabled:text-stone-600",
                "dark:focus-visible:ring-offset-stone-900",
                "motion-reduce:transition-none"
              )}
            >
              <CheckCheck className="size-3.5" aria-hidden="true" />
              {markAll.isPending ? "Marking…" : "Mark all as read"}
            </button>
          </div>

          {/* Body */}
          <div className="max-h-96 overflow-y-auto">
            {list.isLoading && (
              <div className="space-y-2 p-3" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex gap-2">
                    <Skeleton className="size-8 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-4/5" />
                      <Skeleton className="h-3 w-2/3" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {list.isError && (
              <p
                role="alert"
                className="p-4 text-sm text-rose-600 dark:text-rose-400"
              >
                {list.error.message}
              </p>
            )}

            {list.isSuccess && items.length === 0 && (
              <div className="flex flex-col items-center gap-1.5 px-6 py-8 text-center">
                <span className="flex size-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                  <Bell className="size-5" aria-hidden="true" />
                </span>
                <p className="text-sm font-medium text-stone-700 dark:text-stone-200">
                  You're all caught up
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  New notifications will show up here.
                </p>
              </div>
            )}

            {items.length > 0 && (
              <ul>
                {items.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onOpen={onOpenItem}
                  />
                ))}
              </ul>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-stone-100 px-4 py-2.5 text-center dark:border-stone-800">
            <Link
              to="/dashboard/notifications"
              onClick={() => setOpen(false)}
              className={cx(
                "rounded-md px-2 py-1 text-sm font-medium text-emerald-700",
                "transition-colors hover:bg-emerald-50",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "dark:text-emerald-400 dark:hover:bg-emerald-500/10",
                "dark:focus-visible:ring-offset-stone-900",
                "motion-reduce:transition-none"
              )}
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}