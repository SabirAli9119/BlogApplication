import { Link } from "react-router-dom";
import {
  Activity,
  BookOpen,
  BarChart3,
  PenLine,
  FileText,
} from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useOverview } from "@/queries/dashboard";
import { useMyStories } from "@/queries/writing";
import { extractActivity, extractTotals, prioritize } from "@/lib/dashboard";
import { formatCount, timeAgo } from "@/lib/format";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import DevJson from "@/components/dashboard/DevJson";
import StatCard from "@/components/dashboard/StatCard";
import { cx } from "@/lib/utils";

/* ------------------------------ Stat tones -------------------------------- */

const STAT_TONES = ["emerald", "blue", "violet", "amber"];

/* -------------------------------- Overview -------------------------------- */

export default function Overview() {
  useDocumentTitle("Dashboard");

  const { user } = useAuth();
  const overview = useOverview();
  const stories = useMyStories({ page: 1, limit: 4 });

  const totals = prioritize(extractTotals(overview.data));
  const activity = extractActivity(overview.data);
  const latest = stories.data?.items ?? [];

  return (
    <div className="space-y-8">
      {/* Welcome banner */}
      <div
        className={cx(
          "rounded-2xl border p-5 sm:p-8",
          "border-emerald-200/60 bg-gradient-to-r from-emerald-50 via-white to-stone-50",
          "dark:border-emerald-500/15 dark:from-emerald-950/40 dark:via-stone-900 dark:to-stone-900"
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              <PenLine className="size-4" aria-hidden="true" />
              Your workspace
            </p>
            <h1 className="mt-2 font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
              Welcome back{user?.firstName ? `, ${user.firstName}` : ""}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
              Manage your stories and track your writing performance.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button as={Link} to="/write">
              <span className="inline-flex items-center gap-1.5">
                <PenLine className="size-4" aria-hidden="true" />
                Write a story
              </span>
            </Button>
            <Button as={Link} to="/dashboard/analytics" variant="secondary">
              <span className="inline-flex items-center gap-1.5">
                <BarChart3 className="size-4" aria-hidden="true" />
                See analytics
              </span>
            </Button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <section aria-labelledby="totals-heading">
        <div className="mb-4">
          <h2
            id="totals-heading"
            className="flex items-center gap-2 font-serif text-xl font-bold text-stone-900 sm:text-2xl dark:text-stone-50"
          >
            <BarChart3
              className="size-5 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            Your statistics
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            An overview of your writing performance.
          </p>
        </div>

        {/* Loading */}
        {overview.isLoading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
            {[0, 1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-28 w-full rounded-2xl" />
            ))}
          </div>
        )}

        {/* Error */}
        {overview.isError && (
          <Alert tone="error">
            <span className="flex flex-wrap items-center gap-2">
              {overview.error.message}
              <button
                type="button"
                onClick={() => overview.refetch()}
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
        {overview.isSuccess && totals.length === 0 && (
          <p
            className={cx(
              "rounded-2xl border border-dashed p-6 text-sm",
              "border-stone-300 bg-stone-50/60 text-stone-600",
              "dark:border-stone-700 dark:bg-stone-900/40 dark:text-stone-400"
            )}
          >
            Your numbers will show up here once readers start opening your
            stories.
          </p>
        )}

        {/* Cards */}
        {totals.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {totals.slice(0, 8).map((entry, index) => (
              <StatCard
                key={entry.key}
                label={entry.label}
                value={entry.value}
                color={STAT_TONES[index % STAT_TONES.length]}
              />
            ))}
          </div>
        )}
      </section>

      {/* Latest stories */}
      <section
        aria-labelledby="latest-heading"
        className={cx(
          "rounded-2xl border p-5 shadow-sm sm:p-6",
          "border-stone-200 bg-white",
          "dark:border-stone-800 dark:bg-stone-900"
        )}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <div>
            <h2
              id="latest-heading"
              className="flex items-center gap-2 font-serif text-xl font-bold text-stone-900 sm:text-2xl dark:text-stone-50"
            >
              <BookOpen
                className="size-5 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              Your latest stories
            </h2>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
              Recently updated articles.
            </p>
          </div>

          <Link
            to="/dashboard/articles"
            className={cx(
              "shrink-0 rounded-md px-1.5 py-0.5 text-sm font-medium text-emerald-700",
              "transition-colors hover:bg-emerald-50 hover:text-emerald-800",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
              "dark:text-emerald-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300",
              "dark:focus-visible:ring-offset-stone-900",
              "motion-reduce:transition-none"
            )}
          >
            All articles →
          </Link>
        </div>

        {/* Loading */}
        {stories.isLoading && (
          <div className="mt-4 space-y-3" aria-hidden="true">
            {[0, 1, 2].map((n) => (
              <div key={n} className="flex items-center justify-between gap-4">
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {stories.isError && (
          <Alert tone="error" className="mt-4">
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
        {stories.isSuccess && latest.length === 0 && (
          <div
            className={cx(
              "mt-4 rounded-xl border border-dashed px-4 py-6 text-center",
              "border-stone-200 bg-stone-50/60",
              "dark:border-stone-700 dark:bg-stone-900/40"
            )}
          >
            <p className="text-sm font-medium text-stone-700 dark:text-stone-200">
              You haven't written anything yet.
            </p>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
              <Link
                to="/write"
                className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                Start your first story
              </Link>{" "}
              to get going.
            </p>
          </div>
        )}

        {/* List */}
        {latest.length > 0 && (
          <ul className="mt-4 divide-y divide-stone-100 dark:divide-stone-800">
            {latest.map((story) => (
              <li
                key={story.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/write/${story.id}`}
                    className={cx(
                      "block truncate font-medium text-stone-900 transition-colors hover:text-emerald-700",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                      "dark:text-stone-100 dark:hover:text-emerald-400 dark:focus-visible:ring-offset-stone-900",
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

                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
                    <span>{story.status.charAt(0).toUpperCase() + story.status.slice(1)}</span>
                    <span aria-hidden="true" className="text-stone-300 dark:text-stone-600">·</span>
                    <span>updated {timeAgo(story.updatedAt)}</span>
                    {story.status === "published" && (
                      <>
                        <span aria-hidden="true" className="text-stone-300 dark:text-stone-600">·</span>
                        <span className="tabular-nums">
                          {formatCount(story.views)} views
                        </span>
                      </>
                    )}
                  </p>
                </div>

                <span
                  className={cx(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize",
                    story.status === "published"
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                      : story.status === "scheduled"
                        ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
                        : story.status === "draft"
                          ? "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                          : "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
                  )}
                >
                  {story.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Activity */}
      {activity.length > 0 && (
        <section
          aria-labelledby="activity-heading"
          className={cx(
            "rounded-2xl border p-5 shadow-sm sm:p-6",
            "border-stone-200 bg-white",
            "dark:border-stone-800 dark:bg-stone-900"
          )}
        >
          <h2
            id="activity-heading"
            className="flex items-center gap-2 font-serif text-xl font-bold text-stone-900 sm:text-2xl dark:text-stone-50"
          >
            <Activity
              className="size-5 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            Recent activity
          </h2>

          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Your latest account and writing updates.
          </p>

          <ul className="mt-4 divide-y divide-stone-100 dark:divide-stone-800">
            {activity.map((entry) => (
              <li
                key={entry.id}
                className="flex justify-between gap-4 py-4 text-sm"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 size-2 shrink-0 rounded-full bg-emerald-500"
                  />
                  <span className="text-stone-700 dark:text-stone-300">
                    {entry.message}
                  </span>
                </div>

                <time
                  dateTime={entry.createdAt}
                  className="shrink-0 text-xs tabular-nums text-stone-500 dark:text-stone-400"
                >
                  {timeAgo(entry.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DevJson data={overview.data} />
    </div>
  );
}