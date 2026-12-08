import { Link } from "react-router-dom";
import { History as HistoryIcon, Trash2 } from "lucide-react";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageParam } from "@/hooks/usePageParam";
import {
  useClearHistory,
  useHistory,
  useRemoveHistoryItem,
} from "@/queries/library";
import { cx } from "@/lib/utils";
import { timeAgo } from "@/lib/format";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import LibraryRow from "@/components/dashboard/LibraryRow";

export default function History() {
  useDocumentTitle("Reading history");

  const [page, setPage] = usePageParam();
  const history = useHistory(page);
  const removeOne = useRemoveHistoryItem();
  const clear = useClearHistory();

  const items = history.data?.items ?? [];
  const meta = history.data?.meta;

  const onClear = () => {
    if (
      window.confirm(
        "Clear your whole reading history? This can't be undone."
      )
    ) {
      clear.mutate();
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
            <HistoryIcon
              className="size-6 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            Reading history
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Stories you opened recently. Only you can see this.
          </p>
        </div>

        {items.length > 0 && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onClear}
            loading={clear.isPending}
            className={cx(
              "shrink-0 text-rose-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700",
              "dark:text-rose-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              <Trash2 className="size-3.5" aria-hidden="true" />
              Clear history
            </span>
          </Button>
        )}
      </div>

      <div
        className={cx(
          "mt-4 transition-opacity duration-150 motion-reduce:transition-none",
          history.isPlaceholderData && "opacity-60"
        )}
        aria-busy={history.isLoading || history.isPlaceholderData}
      >
        {/* Loading */}
        {history.isLoading && (
          <div className="space-y-4" aria-hidden="true">
            {[0, 1, 2].map((n) => (
              <div
                key={n}
                className="flex items-start gap-4 border-b border-stone-100 py-4 dark:border-stone-800"
              >
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                </div>
                <Skeleton className="h-8 w-20 rounded-md" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {history.isError && (
          <Alert tone="error">
            <span className="flex flex-wrap items-center gap-2">
              {history.error.message}
              <button
                type="button"
                onClick={() => history.refetch()}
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
        {history.isSuccess && items.length === 0 && (
          <EmptyState
            icon={HistoryIcon}
            title="Nothing here yet"
            message="Stories you read will show up here so you can find them again."
            action={
              <Button as={Link} to="/search">
                Find something to read
              </Button>
            }
          />
        )}

        {/* List */}
        {items.length > 0 && (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {items.map((blog) => (
              <LibraryRow
                key={blog.id}
                blog={blog}
                note={blog.when ? `Read ${timeAgo(blog.when)}` : undefined}
                actionLabel="Remove"
                busy={removeOne.isPending}
                onAction={(entry) => removeOne.mutate(entry.id)}
              />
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