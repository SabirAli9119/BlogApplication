import { Link } from "react-router-dom";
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
      <h1 className="font-serif text-3xl font-bold tracking-tight">Bookmarks</h1>
      <p className="mt-1 text-sm text-zinc-600">Stories you saved to read later.</p>

      <div className={cx("mt-4 transition-opacity", bookmarks.isPlaceholderData && "opacity-60")}>
        {bookmarks.isLoading && (
          <div className="space-y-4">
            {[0, 1, 2].map((n) => (
              <Skeleton key={n} className="h-24 w-full" />
            ))}
          </div>
        )}
        {bookmarks.isError && (
          <Alert tone="error">
            {bookmarks.error.message}{" "}
            <button type="button" onClick={() => bookmarks.refetch()} className="font-medium underline">Try again</button>
          </Alert>
        )}
        {bookmarks.isSuccess && items.length === 0 && (
          <EmptyState
            title="No saved stories yet"
            message="Tap the bookmark icon on any story to keep it here."
            action={<Button as={Link} to="/search">Explore stories</Button>}
          />
        )}
        <ul className="divide-y">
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
      </div>

      {meta && <Pagination className="mt-8" page={meta.page} totalPages={meta.totalPages} onChange={setPage} />}
    </div>
  );
}