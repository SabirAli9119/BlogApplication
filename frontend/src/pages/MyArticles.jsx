import { Link, useSearchParams } from "react-router-dom";
import {
  BarChart3,
  ExternalLink,
  PenLine,
  Plus,
  Trash2,
} from "lucide-react";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useDeleteStory, useMyStories } from "@/queries/writing";
import { formatCount, timeAgo } from "@/lib/format";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";

/* ---------------------------------- Tabs ---------------------------------- */

const TABS = [
  { value: "", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "published", label: "Published" },
  { value: "scheduled", label: "Scheduled" },
  { value: "unpublished", label: "Unpublished" },
];

const STATUS_LABELS = {
  draft: "Draft",
  scheduled: "Scheduled",
  published: "Published",
  unpublished: "Unpublished",
  removed: "Removed",
};

const STATUS_STYLES = {
  draft:
    "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300",
  scheduled:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  published:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  unpublished:
    "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400",
  removed:
    "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
};

/* ------------------------------- Status badge ----------------------------- */

function StatusBadge({ status }) {
  const label = STATUS_LABELS[status] ?? status;

  return (
    <span
      className={cx(
        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
        STATUS_STYLES[status] ?? STATUS_STYLES.draft
      )}
    >
      {label}
    </span>
  );
}

/* --------------------------------- My articles ---------------------------- */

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
    if (window.confirm(`Delete “${story.title}”? This can't be undone.`)) {
      remove.mutate(story.id);
    }
  };

  const activeTab = TABS.find((tab) => tab.value === status);
  const emptyLabel = activeTab?.label.toLowerCase();

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
            <PenLine
              className="size-6 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            My articles
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Drafts, scheduled, and published stories.
          </p>
        </div>

        <Button as={Link} to="/write" className="shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <Plus className="size-4" aria-hidden="true" />
            New story
          </span>
        </Button>
      </div>

      {/* Status filter */}
      <nav aria-label="Filter by status" className="mt-6 flex flex-wrap gap-2">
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
              aria-current={active ? "page" : undefined}
              className={cx(
                "inline-block whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium",
                "transition-colors duration-150 motion-reduce:transition-none",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "dark:focus-visible:ring-offset-stone-950",
                active
                  ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 dark:bg-emerald-500 dark:border-emerald-500"
                  : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50 hover:text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-stone-600 dark:hover:bg-stone-800 dark:hover:text-stone-100"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {/* Content */}
      <div
        className={cx(
          "mt-4 transition-opacity duration-150 motion-reduce:transition-none",
          stories.isPlaceholderData && "opacity-60"
        )}
        aria-busy={stories.isLoading || stories.isPlaceholderData}
      >
        {/* Loading */}
        {stories.isLoading && (
          <div className="space-y-4" aria-hidden="true">
            {[0, 1, 2].map((n) => (
              <div
                key={n}
                className="flex items-center justify-between gap-4 border-b border-stone-100 py-4 dark:border-stone-800"
              >
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <Skeleton className="h-8 w-32 rounded-md" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {stories.isError && (
          <Alert tone="error">
            <span className="flex flex-wrap items-center gap-2">
              {stories.error.message}
              <button
                type="button"
                onClick={() => stories.refetch()}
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
        {stories.isSuccess && items.length === 0 && (
          <EmptyState
            icon={status ? PenLine : PenLine}
            title={
              status
                ? `No ${emptyLabel} stories`
                : "You haven't written anything yet"
            }
            message={
              status
                ? `Stories with the “${emptyLabel}” status will show up here.`
                : "Your drafts and published stories will appear here."
            }
            action={
              <Button as={Link} to="/write">
                Write your first story
              </Button>
            }
          />
        )}

        {/* List */}
        {items.length > 0 && (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {items.map((story) => (
              <li
                key={story.id}
                className="flex flex-wrap items-start justify-between gap-4 py-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={story.status} />
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      Updated{" "}
                      <time dateTime={story.updatedAt}>
                        {timeAgo(story.updatedAt)}
                      </time>
                    </span>
                  </div>

                  <Link
                    to={`/write/${story.id}`}
                    className={cx(
                      "mt-1.5 block truncate rounded-sm font-serif text-base font-bold text-stone-900 sm:text-lg",
                      "transition-colors hover:text-emerald-700",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                      "dark:text-stone-50 dark:hover:text-emerald-400 dark:focus-visible:ring-offset-stone-950",
                      "motion-reduce:transition-none"
                    )}
                  >
                    {story.isPlaceholder ? (
                      <em className="font-normal text-stone-400 dark:text-stone-500">
                        Untitled draft
                      </em>
                    ) : (
                      story.title
                    )}
                  </Link>

                  {story.status === "scheduled" && story.scheduledFor && (
                    <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                      Goes live{" "}
                      <time dateTime={story.scheduledFor}>
                        {new Date(story.scheduledFor).toLocaleString()}
                      </time>
                    </p>
                  )}

                  {story.status === "published" && (
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
                      <span className="tabular-nums">
                        {formatCount(story.views)} views
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-stone-300 dark:text-stone-600"
                      >
                        ·
                      </span>
                      <span className="tabular-nums">
                        {formatCount(story.likes)} likes
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-stone-300 dark:text-stone-600"
                      >
                        ·
                      </span>
                      <span className="tabular-nums">
                        {formatCount(story.comments)} comments
                      </span>
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  <Button
                    as={Link}
                    to={`/write/${story.id}`}
                    variant="secondary"
                    size="sm"
                  >
                    Edit
                  </Button>

                  {story.status === "published" && story.slug && (
                    <Button
                      as={Link}
                      to={`/blog/${story.slug}`}
                      variant="ghost"
                      size="sm"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ExternalLink
                          className="size-3.5"
                          aria-hidden="true"
                        />
                        View
                      </span>
                    </Button>
                  )}

                  {story.status === "published" && (
                    <Button
                      as={Link}
                      to={`/dashboard/analytics/${story.id}`}
                      variant="ghost"
                      size="sm"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <BarChart3
                          className="size-3.5"
                          aria-hidden="true"
                        />
                        Analytics
                      </span>
                    </Button>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(story)}
                    disabled={remove.isPending}
                    className={cx(
                      "text-rose-600 hover:bg-rose-50 hover:text-rose-700",
                      "dark:text-rose-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      Delete
                    </span>
                  </Button>
                </div>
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
          onChange={goToPage}
        />
      )}
    </div>
  );
}