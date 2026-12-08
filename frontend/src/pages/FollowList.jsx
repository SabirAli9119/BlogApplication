import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, UserPlus, Users } from "lucide-react";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useFollowList } from "@/queries/users";
import Alert from "@/components/ui/Alert";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import UserRow from "@/components/user/UserRow";
import { cx } from "@/lib/utils";

// kind is "followers" or "following"
export default function FollowList({ kind }) {
  const { username } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const isFollowers = kind === "followers";
  const heading = isFollowers ? "Followers" : "Following";
  useDocumentTitle(`${heading} · @${username}`);

  const list = useFollowList(username, kind, page);
  const items = list.data?.items ?? [];
  const meta = list.data?.meta;

  const goToPage = (number) => {
    setSearchParams(number > 1 ? { page: String(number) } : {});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const Icon = isFollowers ? Users : UserPlus;

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      {/* Back link */}
      <Link
        to={`/u/${username}`}
        className={cx(
          "inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium",
          "text-emerald-700 transition-colors hover:text-emerald-800",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
          "dark:text-emerald-400 dark:hover:text-emerald-300",
          "dark:focus-visible:ring-offset-stone-950",
          "motion-reduce:transition-none"
        )}
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        @{username}
      </Link>

      {/* Page header */}
      <h1 className="mt-2 flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
        <Icon
          className="size-6 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
        {heading}
      </h1>

      <div
        className="mt-6"
        aria-busy={list.isLoading}
      >
        {/* Loading */}
        {list.isLoading && (
          <div className="space-y-4" aria-hidden="true">
            {[0, 1, 2].map((n) => (
              <div key={n} className="flex items-center gap-4">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {list.isError && (
          <Alert tone="error">
            <span className="flex flex-wrap items-center gap-2">
              {list.error.message}
              <button
                type="button"
                onClick={() => list.refetch()}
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
        {list.isSuccess && items.length === 0 && (
          <EmptyState
            icon={Icon}
            title={
              isFollowers ? "No followers yet" : "Not following anyone yet"
            }
            message={
              isFollowers
                ? "When people follow this author, they'll show up here."
                : "People this author follows will show up here."
            }
          />
        )}

        {/* List */}
        {items.length > 0 && (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {items.map((person) => (
              <UserRow
                key={person.id ?? person.username}
                person={person}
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
          onChange={goToPage}
        />
      )}
    </div>
  );
}