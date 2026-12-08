import { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, BarChart3 } from "lucide-react";

import { DEFAULT_RANGE, RANGES } from "@/config/dashboard";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useArticleAnalytics } from "@/queries/dashboard";
import { extractSeries, extractTotals, prioritize } from "@/lib/dashboard";
import Alert from "@/components/ui/Alert";
import Skeleton from "@/components/ui/Skeleton";
import AnalyticsChart from "@/components/dashboard/AnalyticsChart";
import DevJson from "@/components/dashboard/DevJson";
import RangeTabs from "@/components/dashboard/RangeTabs";
import StatCard from "@/components/dashboard/StatCard";
import { cx } from "@/lib/utils";

/* ------------------------------ Stat tones -------------------------------- */

const STAT_TONES = ["emerald", "blue", "violet", "amber"];

/* --------------------------- Article analytics ---------------------------- */

export default function ArticleAnalytics() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const requested = searchParams.get("range");
  const range = RANGES.some((entry) => entry.value === requested)
    ? requested
    : DEFAULT_RANGE;

  const analytics = useArticleAnalytics(id, range);
  const data = analytics.data;

  const title =
    data?.blog?.title ??
    data?.article?.title ??
    data?.title ??
    "Story analytics";

  useDocumentTitle(title);

  const totals = useMemo(() => prioritize(extractTotals(data)), [data]);
  const series = useMemo(() => extractSeries(data), [data]);

  const changeRange = (value) => {
    const next = new URLSearchParams(searchParams);
    next.set("range", value);
    setSearchParams(next, { replace: true });
  };

  const notFound = analytics.isError && analytics.error.status === 404;

  return (
    <div>
      {/* Back link */}
      <Link
        to="/dashboard/analytics"
        className={cx(
          "inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium",
          "text-emerald-700 transition-colors hover:text-emerald-800",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
          "dark:text-emerald-400 dark:hover:text-emerald-300",
          "dark:focus-visible:ring-offset-stone-900",
          "motion-reduce:transition-none"
        )}
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        All analytics
      </Link>

      {/* Header */}
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
            <BarChart3
              className="size-6 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span className="truncate">{title}</span>
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            How this story is performing over time.
          </p>
        </div>

        <RangeTabs value={range} onChange={changeRange} />
      </div>

      {/* Loading */}
      {analytics.isLoading && (
        <div className="mt-6 space-y-4" aria-hidden="true">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      )}

      {/* Error */}
      {analytics.isError && (
        <Alert tone="error" className="mt-6">
          {notFound
            ? "We couldn't find that story, or it isn't yours."
            : analytics.error.message}
        </Alert>
      )}

      {/* Content */}
      {analytics.isSuccess && (
        <div className="mt-6 space-y-8">
          {/* Stats */}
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

          {/* Chart */}
          {series ? (
            <AnalyticsChart
              series={series}
              label="This story's activity over time"
            />
          ) : (
            <Alert tone="info">
              No activity for this story in this period yet.
            </Alert>
          )}
        </div>
      )}

      <DevJson data={data} />
    </div>
  );
}