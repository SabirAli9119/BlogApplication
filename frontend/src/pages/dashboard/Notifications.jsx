import { Link, useSearchParams } from "react-router-dom";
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

export default function Notifications() {
  useDocumentTitle("Notifications");
  const [searchParams] = useSearchParams();
  const unreadOnly = searchParams.get("filter") === "unread";
  const [page, setPage] = usePageParam();

  const list = useNotifications({ page, limit: 15, ...(unreadOnly ? { unread: true } : {}) });
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const remove = useDeleteNotification();
  const clear = useClearNotifications();

  const items = list.data?.items ?? [];
  const meta = list.data?.meta;

  const onOpen = (notification) => {
    if (!notification.read) markRead.mutate(notification.id);
  };

  const onClear = (scope) => {
    const question = scope === "all" ? "Delete all your notifications?" : "Delete the notifications you've already read?";
    if (window.confirm(question)) clear.mutate(scope);
  };

  const tabs = [
    { label: "All", to: "/dashboard/notifications", active: !unreadOnly },
    { label: "Unread", to: "/dashboard/notifications?filter=unread", active: unreadOnly },
  ];

  return (
    <div>
      <h1 className="font-serif text-3xl font-bold tracking-tight">Notifications</h1>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter notifications" className="flex gap-2">
          {tabs.map((tab) => (
            <Link
              key={tab.label}
              to={tab.to}
              aria-current={tab.active ? "true" : undefined}
              className={cx(
                "rounded-full border px-3 py-1.5 text-sm transition-colors",
                tab.active ? "border-brand-600 bg-brand-600 text-white" : "bg-white text-zinc-700 hover:bg-zinc-100"
              )}
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => markAll.mutate()} loading={markAll.isPending}>
            Mark all as read
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onClear("read")} disabled={clear.isPending}>
            Clear read
          </Button>
          <Button variant="ghost" size="sm" className="text-red-600" onClick={() => onClear("all")} disabled={clear.isPending}>
            Clear all
          </Button>
        </div>
      </div>

      <div className={cx("mt-4 rounded-2xl border bg-white transition-opacity", list.isPlaceholderData && "opacity-60")}>
        {list.isLoading && (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-12 w-full" />
            ))}
          </div>
        )}
        {list.isError && (
          <Alert tone="error" className="m-4">
            {list.error.message}{" "}
            <button type="button" onClick={() => list.refetch()} className="font-medium underline">Try again</button>
          </Alert>
        )}
        {list.isSuccess && items.length === 0 && (
          <EmptyState
            className="m-4"
            title={unreadOnly ? "No unread notifications" : "You're all caught up"}
            message="New likes, comments, followers and announcements will show up here."
          />
        )}
        <ul className="divide-y">
          {items.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onOpen={onOpen}
              onDelete={(entry) => remove.mutate(entry.id)}
            />
          ))}
        </ul>
      </div>

      {meta && <Pagination className="mt-8" page={meta.page} totalPages={meta.totalPages} onChange={setPage} />}
    </div>
  );
}