import { Link, useParams, useSearchParams } from "react-router-dom";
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

function Stat({ to, value, label }) {
  const content = (
    <>
      <span className="font-semibold text-zinc-900">{formatCount(value)}</span> {label}
    </>
  );
  return to ? (
    <Link to={to} className="hover:underline">{content}</Link>
  ) : (
    <span>{content}</span>
  );
}

export default function Profile() {
  const { username } = useParams();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const profileQuery = useProfile(username);
  const profile = profileQuery.data;
  useDocumentTitle(profile ? displayName(profile) : "Profile");

  // Which value the API wants for "posts by this author": the username
  const posts = useBlogList({ author: username, page, limit: 9 }, { enabled: Boolean(profile) });

  if (profileQuery.isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10" aria-busy="true">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="-mt-12 ml-6 size-24 rounded-full ring-4 ring-white" />
        <Skeleton className="mt-4 h-8 w-64" />
      </div>
    );
  }

  if (profileQuery.isError) {
    const { status, message } = profileQuery.error;
    if (status === 404 || status === 403) {
      return (
        <div className="mx-auto max-w-xl px-4 py-16">
          <EmptyState
            title={status === 404 ? "We can't find that person" : "This profile is private"}
            message={status === 404 ? "The account may have been removed or renamed." : message}
            action={<Button as={Link} to="/">Back to home</Button>}
          />
        </div>
      );
    }
    return <ErrorState message={message} onRetry={profileQuery.refetch} />;
  }

  const isSelf = Boolean(user) && idOf(user) === profile.id;
  const items = posts.data?.items ?? [];
  const meta = posts.data?.meta;
  const base = `/u/${profile.username}`;

  const goToPage = (number) => {
    setSearchParams(number > 1 ? { page: String(number) } : {});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:px-6">
      <div className="overflow-hidden rounded-2xl">
        {profile.cover ? (
          <img src={profile.cover} alt="" className="h-40 w-full object-cover sm:h-56" />
        ) : (
          <div aria-hidden="true" className="h-40 w-full bg-linear-to-br from-brand-100 to-brand-200 sm:h-56" />
        )}
      </div>

      <div className="-mt-12 flex flex-wrap items-end justify-between gap-4 px-4 sm:px-6">
        <Avatar user={profile} size="xl" className="ring-4 ring-white" />
        <div className="pb-1">
          {isSelf ? (
            <Button as={Link} to="/dashboard/settings" variant="secondary">Edit profile</Button>
          ) : (
            <FollowButton profile={profile} />
          )}
        </div>
      </div>

      <div className="mt-4 px-4 sm:px-6">
        <h1 className="font-serif text-3xl font-bold tracking-tight">{displayName(profile)}</h1>
        <p className="text-zinc-500">@{profile.username}</p>
        {profile.headline && <p className="mt-2 text-zinc-800">{profile.headline}</p>}
        {profile.bio && <p className="mt-2 max-w-2xl whitespace-pre-line text-zinc-600">{profile.bio}</p>}

        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-zinc-600">
          <Stat value={profile.posts} label={profile.posts === 1 ? "story" : "stories"} />
          <Stat to={`${base}/followers`} value={profile.followers} label={profile.followers === 1 ? "follower" : "followers"} />
          <Stat to={`${base}/following`} value={profile.following} label="following" />
          {profile.joinedAt && <span>Joined {formatDate(profile.joinedAt)}</span>}
        </p>
      </div>

      <section aria-labelledby="stories-heading" className="mt-10 border-t pt-8">
        <h2 id="stories-heading" className="font-serif text-2xl font-bold">Stories</h2>

        {posts.isLoading && (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((n) => (
              <BlogCardSkeleton key={n} />
            ))}
          </div>
        )}
        {posts.isError && (
          <Alert tone="error" className="mt-6">
            {posts.error.message}{" "}
            <button type="button" onClick={() => posts.refetch()} className="font-medium underline">Try again</button>
          </Alert>
        )}
        {posts.isSuccess && items.length === 0 && (
          <EmptyState
            className="mt-6"
            title={isSelf ? "You haven't published anything yet" : "No stories yet"}
            message={isSelf ? "Your published stories will appear here." : `${displayName(profile)} hasn't published a story yet.`}
            action={isSelf ? <Button as={Link} to="/write">Write a story</Button> : undefined}
          />
        )}

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((blog) => (
            <BlogCard key={blog.id} blog={blog} />
          ))}
        </div>

        {meta && <Pagination className="mt-8" page={meta.page} totalPages={meta.totalPages} onChange={goToPage} />}
      </section>
    </div>
  );
}