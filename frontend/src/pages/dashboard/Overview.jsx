import { Link } from "react-router-dom";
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

export default function Overview() {
  useDocumentTitle("Dashboard");
  const { user } = useAuth();
  const overview = useOverview();
  const stories = useMyStories({ page: 1, limit: 4 });

  const totals = prioritize(extractTotals(overview.data));
  const activity = extractActivity(overview.data);
  const latest = stories.data?.items ?? [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold tracking-tight">
          Welcome back{user?.firstName ? `, ${user.firstName}` : ""}
        </h1>
        <div className="flex gap-2">
          <Button as={Link} to="/write">Write a story</Button>
          <Button as={Link} to="/dashboard/analytics" variant="secondary">See analytics</Button>
        </div>
      </div>

      <section aria-labelledby="totals-heading" className="mt-8">
        <h2 id="totals-heading" className="sr-only">Your totals</h2>
        {overview.isLoading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        )}
        {overview.isError && (
          <Alert tone="error">
            {overview.error.message}{" "}
            <button type="button" onClick={() => overview.refetch()} className="font-medium underline">Try again</button>
          </Alert>
        )}
        {overview.isSuccess && totals.length === 0 && (
          <p className="text-sm text-zinc-600">Your numbers will show up here once readers start opening your stories.</p>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {totals.slice(0, 8).map((entry) => (
            <StatCard key={entry.key} label={entry.label} value={entry.value} />
          ))}
        </div>
      </section>

      <section aria-labelledby="latest-heading" className="mt-10">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="latest-heading" className="font-serif text-2xl font-bold">Your latest stories</h2>
          <Link to="/dashboard/articles" className="text-sm font-medium text-brand-700 hover:underline">All articles</Link>
        </div>
        {stories.isLoading && <Skeleton className="mt-4 h-24 w-full" />}
        {stories.isSuccess && latest.length === 0 && (
          <p className="mt-3 text-sm text-zinc-600">
            You haven't written anything yet.{" "}
            <Link to="/write" className="font-medium text-brand-700 hover:underline">Start your first story</Link>.
          </p>
        )}
        <ul className="mt-2 divide-y">
          {latest.map((story) => (
            <li key={story.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <Link to={`/write/${story.id}`} className="block truncate font-medium hover:underline">
                  {story.isPlaceholder ? <em className="font-normal text-zinc-500">Untitled draft</em> : story.title}
                </Link>
                <p className="text-xs text-zinc-500">
                  {story.status.charAt(0).toUpperCase() + story.status.slice(1)} · updated {timeAgo(story.updatedAt)}
                  {story.status === "published" && ` · ${formatCount(story.views)} views`}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {activity.length > 0 && (
        <section aria-labelledby="activity-heading" className="mt-10">
          <h2 id="activity-heading" className="font-serif text-2xl font-bold">Recent activity</h2>
          <ul className="mt-2 divide-y">
            {activity.map((entry) => (
              <li key={entry.id} className="flex justify-between gap-4 py-3 text-sm">
                <span>{entry.message}</span>
                <span className="shrink-0 text-xs text-zinc-500">{timeAgo(entry.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DevJson data={overview.data} />
    </div>
  );
}