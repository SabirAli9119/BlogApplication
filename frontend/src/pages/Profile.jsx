import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  FileText,
  PenLine,
  UserRound,
  Users,
} from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useBlogList } from "@/queries/blogs";
import { useProfile } from "@/queries/users";
import { idOf } from "@/lib/normalize";
import { displayName } from "@/lib/user";
import { formatCount, formatDate } from "@/lib/format";

import Alert from "@/components/ui/Alert";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import ErrorState from "@/components/feedback/ErrorState";
import BlogCard, { BlogCardSkeleton } from "@/components/blog/BlogCard";
import FollowButton from "@/components/user/FollowButton";
import { cx } from "@/lib/utils";

/* ----------------------------------- Stat --------------------------------- */

function Stat({ to, value, label, icon: Icon }) {
  const content = (
    <span className="inline-flex items-center gap-2.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
        <Icon className="size-4" aria-hidden="true" />
      </span>

      <span className="min-w-0">
        <span className="block font-bold tabular-nums text-stone-900 dark:text-stone-50">
          {formatCount(value)}
        </span>
        <span className="block text-xs text-stone-500 dark:text-stone-400">
          {label}
        </span>
      </span>
    </span>
  );

  return to ? (
    <Link
      to={to}
      className={cx(
        "rounded-xl transition-colors",
        "hover:bg-stone-50",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
        "dark:hover:bg-stone-800/70 dark:focus-visible:ring-offset-stone-950",
        "motion-reduce:transition-none"
      )}
    >
      {content}
    </Link>
  ) : (
    <div>{content}</div>
  );
}

/* ------------------------------ Profile loading --------------------------- */

function ProfileLoading() {
  return (
    <div
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-label="Loading profile"
    >
      <Skeleton className="h-40 w-full rounded-2xl sm:h-56" />

      <div className="relative -mt-12 flex items-end gap-4 px-4 sm:-mt-16 sm:px-8">
        <Skeleton className="size-24 shrink-0 rounded-full ring-4 ring-white sm:size-32 dark:ring-stone-950" />
      </div>

      <div className="mt-5 space-y-3 px-2 sm:px-4">
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-16 w-full max-w-xl" />
        <div className="flex flex-wrap gap-3 pt-3">
          <Skeleton className="h-14 w-32 rounded-xl" />
          <Skeleton className="h-14 w-32 rounded-xl" />
          <Skeleton className="h-14 w-32 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- Profile ------------------------------- */

export default function Profile() {
  const { username } = useParams();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const profileQuery = useProfile(username);
  const profile = profileQuery.data;

  useDocumentTitle(profile ? displayName(profile) : "Profile");

  // Fetch stories using the author's username.
  const posts = useBlogList(
    { author: username, page, limit: 9 },
    { enabled: Boolean(profile) }
  );

  /* -------------------------------- States -------------------------------- */

  if (profileQuery.isLoading) {
    return <ProfileLoading />;
  }

  if (profileQuery.isError) {
    const { status, message } = profileQuery.error;

    if (status === 404 || status === 403) {
      return (
        <div className="mx-auto w-full max-w-xl px-4 py-16 sm:py-24">
          <EmptyState
            icon={UserRound}
            title={
              status === 404
                ? "We can't find that person"
                : "This profile is private"
            }
            message={
              status === 404
                ? "The account may have been removed or renamed."
                : message
            }
            action={
              <Button as={Link} to="/">
                Back to home
              </Button>
            }
          />
        </div>
      );
    }

    return <ErrorState message={message} onRetry={profileQuery.refetch} />;
  }

  if (!profile) return null;

  const isSelf = Boolean(user) && idOf(user) === profile.id;
  const items = posts.data?.items ?? [];
  const meta = posts.data?.meta;
  const base = `/u/${profile.username}`;

  const goToPage = (number) => {
    setSearchParams(number > 1 ? { page: String(number) } : {});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* -------------------------------- Render -------------------------------- */

  return (
    <main className="min-h-screen w-full bg-stone-50/70 pb-12 dark:bg-stone-950">
      <div className="mx-auto w-full max-w-5xl px-4 pt-5 sm:px-6 sm:pt-8 lg:px-8">
        {/* Cover + avatar + actions */}
        <section className="relative">
          <div
            className={cx(
              "relative h-36 overflow-hidden rounded-2xl bg-gradient-to-br",
              "from-emerald-100 via-teal-100 to-emerald-200",
              "sm:h-48 md:h-60",
              "dark:from-emerald-950 dark:via-teal-950 dark:to-emerald-950"
            )}
          >
            {profile.cover ? (
              <img
                src={profile.cover}
                alt=""
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              <>
                <div
                  aria-hidden="true"
                  className="absolute -right-10 -top-20 size-64 rounded-full border-[35px] border-white/20"
                />
                <div
                  aria-hidden="true"
                  className="absolute -bottom-28 left-[15%] size-72 rounded-full border-[45px] border-white/20"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-emerald-900/5 to-transparent"
                />
              </>
            )}
          </div>

          <div className="relative -mt-11 flex flex-wrap items-end justify-between gap-3 px-4 sm:-mt-14 sm:px-8">
            <div className="rounded-full bg-white p-1.5 shadow-md dark:bg-stone-950">
              <Avatar
                user={profile}
                size="xl"
                className="size-20 ring-2 ring-emerald-100 sm:size-28 dark:ring-emerald-500/20"
              />
            </div>

            <div className="flex shrink-0 items-center gap-2 pb-1 sm:pb-2">
              {isSelf ? (
                <Button
                  as={Link}
                  to="/dashboard/settings"
                  variant="secondary"
                  className="gap-2 rounded-xl"
                >
                  <PenLine className="size-4" aria-hidden="true" />
                  Edit profile
                </Button>
              ) : (
                <FollowButton profile={profile} />
              )}
            </div>
          </div>
        </section>

        {/* Profile info */}
        <section className="mt-5 px-1 sm:px-4">
          <div className="max-w-3xl">
            <h1 className="break-words font-serif text-2xl font-bold tracking-tight text-stone-950 sm:text-3xl md:text-4xl dark:text-white">
              {displayName(profile)}
            </h1>

            <p className="mt-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              @{profile.username}
            </p>

            {profile.headline && (
              <p className="mt-3 break-words text-base font-semibold text-stone-800 sm:text-lg dark:text-stone-200">
                {profile.headline}
              </p>
            )}

            {profile.bio && (
              <p className="mt-2 whitespace-pre-line break-words text-sm leading-7 text-stone-600 sm:text-base dark:text-stone-400">
                {profile.bio}
              </p>
            )}

            {profile.joinedAt && (
              <p className="mt-4 inline-flex items-center gap-2 text-xs text-stone-500 sm:text-sm dark:text-stone-400">
                <CalendarDays
                  className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                Joined{" "}
                <time dateTime={profile.joinedAt}>
                  {formatDate(profile.joinedAt)}
                </time>
              </p>
            )}
          </div>

          {/* Stats */}
          <div
            className={cx(
              "mt-6 grid grid-cols-2 gap-3 rounded-2xl border p-3 shadow-sm",
              "border-stone-200 bg-white",
              "sm:grid-cols-3 sm:gap-5 sm:p-5",
              "dark:border-stone-800 dark:bg-stone-900"
            )}
          >
            <Stat
              value={profile.posts}
              label={
                profile.posts === 1
                  ? "Story published"
                  : "Stories published"
              }
              icon={FileText}
            />
            <Stat
              to={`${base}/followers`}
              value={profile.followers}
              label={profile.followers === 1 ? "Follower" : "Followers"}
              icon={Users}
            />
            <Stat
              to={`${base}/following`}
              value={profile.following}
              label="Following"
              icon={UserRound}
            />
          </div>
        </section>

        {/* Stories */}
        <section aria-labelledby="stories-heading" className="mt-10 sm:mt-14">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4 dark:border-stone-800">
            <div className="min-w-0">
              <h2
                id="stories-heading"
                className="font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50"
              >
                Stories
              </h2>
              <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                {isSelf
                  ? "Your published stories and ideas."
                  : `Stories published by ${displayName(profile)}.`}
              </p>
            </div>

            {isSelf && (
              <Button
                as={Link}
                to="/write"
                className="shrink-0 gap-2 rounded-xl"
              >
                <PenLine className="size-4" aria-hidden="true" />
                Write a story
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>

          {/* Loading */}
          {posts.isLoading && (
            <div
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
              aria-hidden="true"
            >
              {[0, 1, 2].map((n) => (
                <BlogCardSkeleton key={n} />
              ))}
            </div>
          )}

          {/* Error */}
          {posts.isError && (
            <Alert tone="error" className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{posts.error.message}</span>
                <button
                  type="button"
                  onClick={() => posts.refetch()}
                  className={cx(
                    "shrink-0 rounded-md px-2 py-0.5 font-semibold text-emerald-700",
                    "underline decoration-emerald-700/30 underline-offset-2",
                    "transition-colors hover:bg-emerald-50 hover:no-underline",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                    "dark:text-emerald-400 dark:decoration-emerald-400/30",
                    "dark:hover:bg-emerald-500/10",
                    "dark:focus-visible:ring-offset-stone-900",
                    "motion-reduce:transition-none"
                  )}
                >
                  Try again
                </button>
              </div>
            </Alert>
          )}

          {/* Empty */}
          {posts.isSuccess && items.length === 0 && (
            <div
              className={cx(
                "rounded-2xl border border-dashed px-4 py-10 sm:py-14",
                "border-stone-300 bg-white",
                "dark:border-stone-700 dark:bg-stone-900/50"
              )}
            >
              <EmptyState
                icon={FileText}
                title={
                  isSelf
                    ? "You haven't published anything yet"
                    : "No stories yet"
                }
                message={
                  isSelf
                    ? "Share your first story with the community. Your published stories will appear here."
                    : `${displayName(profile)} hasn't published a story yet. Check back later for new stories.`
                }
                action={
                  isSelf ? (
                    <Button as={Link} to="/write">
                      Write your first story
                    </Button>
                  ) : undefined
                }
              />
            </div>
          )}

          {/* Story cards */}
          {items.length > 0 && (
            <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {items.map((blog) => (
                <BlogCard key={blog.id} blog={blog} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {meta && meta.totalPages > 1 && (
            <div className="mt-10 flex justify-center border-t border-stone-200 pt-6 dark:border-stone-800">
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                onChange={goToPage}
              />
            </div>
          )}
        </section>
      </div>
    </main>
  );
}