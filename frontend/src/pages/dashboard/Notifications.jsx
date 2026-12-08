import { Link, useSearchParams } from "react-router-dom";
import { Bell, CheckCheck, Inbox, Trash2 } from "lucide-react";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageParam } from "@/hooks/usePageParam";
import {
  useClearNotifications,
  useDeleteNotification,
  useMarkAllRead,
  useMarkRead,
  useNotifications,
} from "@/queries/notifications";
import { cx } from "@/lib/utils";

import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import NotificationItem from "@/components/notifications/NotificationItem";

/* ------------------------------ Tab styles ------------------------------- */

const tabClass = (active) =>
  cx(
    "relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium",
    "transition-colors duration-150 motion-reduce:transition-none",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
    "dark:focus-visible:ring-offset-stone-950",
    active
      ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 dark:bg-emerald-500"
      : "border border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50 hover:text-stone-950 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-stone-600 dark:hover:bg-stone-800 dark:hover:text-stone-100"
  );

/* -------------------------------- Page ----------------------------------- */

export default function Notifications() {
  useDocumentTitle("Notifications");

  const [searchParams] = useSearchParams();
  const unreadOnly = searchParams.get("filter") === "unread";
  const [page, setPage] = usePageParam();

  const list = useNotifications({
    page,
    limit: 15,
    ...(unreadOnly ? { unread: true } : {}),
  });

  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const remove = useDeleteNotification();
  const clear = useClearNotifications();

  const items = list.data?.items ?? [];
  const meta = list.data?.meta;
  const hasAnyPending =
    markAll.isPending || remove.isPending || clear.isPending;

  const onOpen = (notification) => {
    if (!notification.read) markRead.mutate(notification.id);
  };

  const onClear = (scope) => {
    const question =
      scope === "all"
        ? "Delete all your notifications? This can't be undone."
        : "Delete the notifications you've already read?";
    if (window.confirm(question)) clear.mutate(scope);
  };

  const tabs = [
    {
      label: "All",
      to: "/dashboard/notifications",
      active: !unreadOnly,
    },
    {
      label: "Unread",
      to: "/dashboard/notifications?filter=unread",
      active: unreadOnly,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header */}
      <header>
        <div className="flex items-center gap-2.5">
          <span
            className={cx(
              "flex size-9 items-center justify-center rounded-xl",
              "bg-emerald-100 text-emerald-700",
              "dark:bg-emerald-500/15 dark:text-emerald-400"
            )}
          >
            <Bell className="size-4" aria-hidden="true" />
          </span>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
            Notifications
          </h1>
        </div>
        <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
          Likes, comments, followers, and announcements — all in one place.
        </p>
      </header>

      {/* Tabs + actions */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <nav
          aria-label="Filter notifications"
          className="flex flex-wrap items-center gap-2"
        >
          {tabs.map((tab) => (
            <Link
              key={tab.label}
              to={tab.to}
              aria-current={tab.active ? "page" : undefined}
              className={tabClass(tab.active)}
            >
              {tab.label === "Unread" && (
                <Inbox className="size-3.5" aria-hidden="true" />
              )}
              {tab.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => markAll.mutate()}
            loading={markAll.isPending}
            disabled={hasAnyPending}
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCheck className="size-4" aria-hidden="true" />
              Mark all read
            </span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onClear("read")}
            disabled={clear.isPending || markAll.isPending}
          >
            Clear read
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onClear("all")}
            disabled={clear.isPending || markAll.isPending}
            className={cx(
              "text-rose-600 hover:bg-rose-50 hover:text-rose-700",
              "dark:text-rose-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              <Trash2 className="size-4" aria-hidden="true" />
              Clear all
            </span>
          </Button>
        </div>
      </div>

      {/* List card */}
      <div
        className={cx(
          "mt-6 overflow-hidden rounded-2xl border shadow-sm",
          "border-stone-200 bg-white",
          "dark:border-stone-800 dark:bg-stone-900 dark:shadow-black/20",
          "transition-opacity duration-200 motion-reduce:transition-none",
          list.isPlaceholderData && "opacity-60"
        )}
        aria-busy={list.isFetching}
      >
        {/* Loading */}
        {list.isLoading && (
          <div className="space-y-3 p-4" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((n) => (
              <div key={n} className="flex gap-3">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4 rounded" />
                  <Skeleton className="h-3 w-1/3 rounded" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {list.isError && (
          <Alert tone="error" className="m-4">
            <span className="flex flex-wrap items-center gap-2">
              <span>
                {list.error?.message || "We couldn't load notifications."}
              </span>
              <button
                type="button"
                onClick={() => list.refetch()}
                className={cx(
                  "rounded-md px-2 py-0.5 font-medium text-emerald-700",
                  "underline decoration-emerald-700/30 underline-offset-2",
                  "transition-colors hover:bg-emerald-50 hover:decoration-emerald-700",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                  "dark:text-emerald-400 dark:decoration-emerald-400/30",
                  "dark:hover:bg-emerald-500/10 dark:hover:decoration-emerald-400",
                  "dark:focus-visible:ring-offset-stone-900",
                  "motion-reduce:transition-none"
                )}
              >
                Try again
              </button>
            </span>
          </Alert>
        )}

        {/* Empty */}
        {list.isSuccess && items.length === 0 && (
          <div className="p-8">
            <EmptyState
              icon={unreadOnly ? Inbox : Bell}
              title={
                unreadOnly ? "No unread notifications" : "You're all caught up"
              }
              message="New likes, comments, followers, and announcements will show up here."
              action={
                unreadOnly ? (
                  <Button as={Link} to="/dashboard/notifications" variant="secondary">
                    View all notifications
                  </Button>
                ) : undefined
              }
            />
          </div>
        )}

        {/* List */}
        {items.length > 0 && (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {items.map((notification) => (
              <li key={notification.id}>
                <NotificationItem
                  notification={notification}
                  onOpen={onOpen}
                  onDelete={(entry) => remove.mutate(entry.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <Pagination
          className="mt-8"
          page={meta.page}
          totalPages={meta.totalPages}
          onChange={setPage}
        />
      )}
    </div>
  );
}