
import { Link, useSearchParams } from "react-router-dom";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useDeleteStory, useMyStories } from "@/queries/writing";
import { formatCount, timeAgo } from "@/lib/format";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";

const TABS = [
  { value: "", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "published", label: "Published" },
  { value: "scheduled", label: "Scheduled" },
  { value: "unpublished", label: "Unpublished" },
];

const STATUS_STYLES = {
  draft: "bg-zinc-100 text-zinc-700",
  scheduled: "bg-amber-100 text-amber-800",
  published: "bg-brand-100 text-brand-700",
  unpublished: "bg-zinc-100 text-zinc-600",
  removed: "bg-red-100 text-red-700",
};

function StatusBadge({ status }) {
  const label = status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <span
      className={cx(
        "rounded-full px-2.5 py-0.5 text-xs font-medium",
        STATUS_STYLES[status] ?? STATUS_STYLES.draft
      )}
    >
      {label}
    </span>
  );
}

export default function MyArticles() {
  useDocumentTitle("My articles");

  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const stories = useMyStories({ status, page, limit: 10 });
  const remove = useDeleteStory();

  const items = stories.data?.items ?? [];
  const meta = stories.data?.meta;

  const goToPage = (number) => {
    const next = new URLSearchParams(searchParams);

    if (number > 1) next.set("page", String(number));
    else next.delete("page");

    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onDelete = (story) => {
    if (
      window.confirm(
        `Delete “${story.title}”? This can't be undone.`
      )
    ) {
      remove.mutate(story.id);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold tracking-tight">
          My articles
        </h1>

        <Button as={Link} to="/write">
          New story
        </Button>
      </div>

      <nav
        aria-label="Filter by status"
        className="mt-6 flex flex-wrap gap-2"
      >
        {TABS.map((tab) => {
          const active = tab.value === status;

          return (
            <Link
              key={tab.value || "all"}
              to={
                tab.value
                  ? `/dashboard/articles?status=${tab.value}`
                  : "/dashboard/articles"
              }
              aria-current={active ? "true" : undefined}
              className={cx(
                "rounded-full border px-3 py-1.5 text-sm transition-colors",
                active
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "bg-white text-zinc-700 hover:bg-zinc-100"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <div
        className={cx(
          "mt-4 transition-opacity",
          stories.isPlaceholderData && "opacity-60"
        )}
      >
        {stories.isLoading && (
          <div className="space-y-4">
            {[0, 1, 2].map((n) => (
              <Skeleton key={n} className="h-20 w-full" />
            ))}
          </div>
        )}

        {stories.isError && (
          <Alert tone="error">
            {stories.error.message}{" "}
            <button
              type="button"
              onClick={() => stories.refetch()}
              className="font-medium underline"
            >
              Try again
            </button>
          </Alert>
        )}

        {stories.isSuccess && items.length === 0 && (
          <EmptyState
            title={
              status
                ? `No ${status} stories`
                : "You haven't written anything yet"
            }
            message={
              status
                ? "Stories with this status will show up here."
                : "Your drafts and published stories will appear here."
            }
            action={
              <Button as={Link} to="/write">
                Write your first story
              </Button>
            }
          />
        )}

        <ul className="divide-y">
          {items.map((story) => (
            <li
              key={story.id}
              className="flex flex-wrap items-center gap-4 py-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={story.status} />

                  <span className="text-xs text-zinc-500">
                    Updated {timeAgo(story.updatedAt)}
                  </span>
                </div>

                <Link
                  to={`/write/${story.id}`}
                  className="mt-1 block truncate font-serif text-lg font-bold hover:underline"
                >
                  {story.isPlaceholder ? (
                    <em className="font-normal text-zinc-500">
                      Untitled draft
                    </em>
                  ) : (
                    story.title
                  )}
                </Link>

                {story.status === "scheduled" &&
                  story.scheduledFor && (
                    <p className="text-sm text-zinc-600">
                      Goes live{" "}
                      {new Date(
                        story.scheduledFor
                      ).toLocaleString()}
                    </p>
                  )}

                {story.status === "published" && (
                  <p className="text-xs text-zinc-500">
                    {formatCount(story.views)} views ·{" "}
                    {formatCount(story.likes)} likes ·{" "}
                    {formatCount(story.comments)} comments
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  as={Link}
                  to={`/write/${story.id}`}
                  variant="secondary"
                  size="sm"
                >
                  Edit
                </Button>

                {story.status === "published" &&
                  story.slug && (
                    <Button
                      as={Link}
                      to={`/blog/${story.slug}`}
                      variant="ghost"
                      size="sm"
                    >
                      View
                    </Button>
                  )}

                {/* Analytics button for published stories */}
                {story.status === "published" && (
                  <Button
                    as={Link}
                    to={`/dashboard/analytics/${story.id}`}
                    variant="ghost"
                    size="sm"
                  >
                    Analytics
                  </Button>
                )}

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(story)}
                  disabled={remove.isPending}
                  className="text-red-600"
                >
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {meta && (
        <Pagination
          className="mt-8"
          page={meta.page}
          totalPages={meta.totalPages}
          onChange={goToPage}
        />
      )}
    </div>
  );
}
