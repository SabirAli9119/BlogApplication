import { Link } from "react-router-dom";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageParam } from "@/hooks/usePageParam";
import { useClearHistory, useHistory, useRemoveHistoryItem } from "@/queries/library";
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
    if (window.confirm("Clear your whole reading history?")) clear.mutate();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight">Reading history</h1>
          <p className="mt-1 text-sm text-zinc-600">Stories you opened recently. Only you can see this.</p>
        </div>
        {items.length > 0 && (
          <Button variant="secondary" size="sm" onClick={onClear} loading={clear.isPending}>
            Clear history
          </Button>
        )}
      </div>

      <div className={cx("mt-4 transition-opacity", history.isPlaceholderData && "opacity-60")}>
        {history.isLoading && (
          <div className="space-y-4">
            {[0, 1, 2].map((n) => (
              <Skeleton key={n} className="h-24 w-full" />
            ))}
          </div>
        )}
        {history.isError && (
          <Alert tone="error">
            {history.error.message}{" "}
            <button type="button" onClick={() => history.refetch()} className="font-medium underline">Try again</button>
          </Alert>
        )}
        {history.isSuccess && items.length === 0 && (
          <EmptyState
            title="Nothing here yet"
            message="Stories you read will show up here so you can find them again."
            action={<Button as={Link} to="/search">Find something to read</Button>}
          />
        )}
        <ul className="divide-y">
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
      </div>

      {meta && <Pagination className="mt-8" page={meta.page} totalPages={meta.totalPages} onChange={setPage} />}
    </div>
  );
}