import { Link } from "react-router-dom";
import { Bookmark } from "lucide-react";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageParam } from "@/hooks/usePageParam";
import { useBookmarks, useRemoveBookmark } from "@/queries/library";
import { cx } from "@/lib/utils";
import { timeAgo } from "@/lib/format";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import LibraryRow from "@/components/dashboard/LibraryRow";

export default function Bookmarks() {
  useDocumentTitle("Bookmarks");

  const [page, setPage] = usePageParam();
  const bookmarks = useBookmarks(page);
  const remove = useRemoveBookmark();

  const items = bookmarks.data?.items ?? [];
  const meta = bookmarks.data?.meta;

  return (
    <div>
      {/* Header */}
      <div>
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
          <Bookmark
            className="size-6 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          Bookmarks
        </h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          Stories you saved to read later.
        </p>
      </div>

      <div
        className={cx(
          "mt-4 transition-opacity duration-150 motion-reduce:transition-none",
          bookmarks.isPlaceholderData && "opacity-60"
        )}
        aria-busy={bookmarks.isLoading || bookmarks.isPlaceholderData}
      >
        {/* Loading */}
        {bookmarks.isLoading && (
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
        {bookmarks.isError && (
          <Alert tone="error">
            <span className="flex flex-wrap items-center gap-2">
              {bookmarks.error.message}
              <button
                type="button"
                onClick={() => bookmarks.refetch()}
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
        {bookmarks.isSuccess && items.length === 0 && (
          <EmptyState
            icon={Bookmark}
            title="No saved stories yet"
            message="Tap the bookmark icon on any story to keep it here."
            action={
              <Button as={Link} to="/search">
                Explore stories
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
                note={blog.when ? `Saved ${timeAgo(blog.when)}` : undefined}
                actionLabel="Remove"
                busy={remove.isPending}
                onAction={(entry) => remove.mutate(entry.id)}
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