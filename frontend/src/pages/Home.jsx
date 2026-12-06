import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useBlogList, useFeatured, usePopularCategories, useRecommended, useTrending } from "@/queries/blogs";
import { APP_NAME } from "@/config/app";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import BlogCard, { BlogCardSkeleton, BlogRowSkeleton } from "@/components/blog/BlogCard";
import CategoryChips from "@/components/blog/CategoryChips";
import TrendingList from "@/components/blog/TrendingList";

function SectionHeader({ title, to, linkLabel }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="font-serif text-2xl font-bold">{title}</h2>
      {to && (
        <Link to={to} className="text-sm font-medium text-brand-700 hover:underline">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

function SectionError({ error, onRetry }) {
  return (
    <Alert tone="error">
      {error?.message || "We couldn't load this section."}{" "}
      <button type="button" onClick={() => onRetry()} className="font-medium underline">
        Try again
      </button>
    </Alert>
  );
}

function Hero() {
  return (
    <section className="border-b bg-brand-50">
      <div className="mx-auto max-w-7xl px-4 py-16 lg:px-6 lg:py-20">
        <h1 className="max-w-2xl font-serif text-5xl font-bold tracking-tight sm:text-6xl">
          Stories worth reading, ideas worth sharing.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-zinc-700">
          {APP_NAME} is a place to write, read and connect with people who care about what you have to say.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button as={Link} to="/register" size="lg">Get started</Button>
          <Button as={Link} to="/search" variant="secondary" size="lg">Explore stories</Button>
        </div>
      </div>
    </section>
  );
}

function Welcome({ user }) {
  return (
    <section className="border-b bg-brand-50">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-8 lg:px-6">
        <h1 className="font-serif text-3xl font-bold tracking-tight">
          Welcome back{user.firstName ? `, ${user.firstName}` : ""}
        </h1>
        <div className="flex gap-3">
          <Button as={Link} to="/write">Write a story</Button>
          <Button as={Link} to="/dashboard" variant="secondary">Your dashboard</Button>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  useDocumentTitle();
  const { user } = useAuth();

  const topics = usePopularCategories();
  const featured = useFeatured(4);
  const trending = useTrending(5);
  const latest = useBlogList({ limit: 8 });
  const recommended = useRecommended(4, Boolean(user));

  const featuredPosts = featured.data ?? [];
  const latestPosts = latest.data?.items ?? [];
  const recommendedPosts = recommended.data ?? [];
  const trendingPosts = trending.data ?? [];

  return (
    <>
      {user ? <Welcome user={user} /> : <Hero />}

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 lg:px-6">
        {(topics.data?.length ?? 0) > 0 && (
          <CategoryChips
            categories={topics.data.slice(0, 10)}
            getHref={(category) => `/search?category=${encodeURIComponent(category.slug ?? "")}`}
            label="Popular topics"
          />
        )}

        {featured.isLoading && <Skeleton className="h-72 w-full rounded-2xl" />}
        {featured.isError && <SectionError error={featured.error} onRetry={featured.refetch} />}
        {featuredPosts.length > 0 && (
          <section aria-labelledby="featured-heading">
            <h2 id="featured-heading" className="mb-4 font-serif text-2xl font-bold">Featured</h2>
            <BlogCard blog={featuredPosts[0]} variant="featured" />
            {featuredPosts.length > 1 && (
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {featuredPosts.slice(1, 4).map((blog) => (
                  <BlogCard key={blog.id} blog={blog} />
                ))}
              </div>
            )}
          </section>
        )}

        <div className="grid gap-12 lg:grid-cols-3">
          <div className="space-y-12 lg:col-span-2">
            {user && recommendedPosts.length > 0 && (
              <section aria-labelledby="recommended-heading">
                <h2 id="recommended-heading" className="mb-2 font-serif text-2xl font-bold">Recommended for you</h2>
                <div>
                  {recommendedPosts.map((blog) => (
                    <BlogCard key={blog.id} blog={blog} variant="row" />
                  ))}
                </div>
              </section>
            )}

            <section aria-labelledby="latest-heading">
              <div className="mb-2 flex items-baseline justify-between gap-4">
                <h2 id="latest-heading" className="font-serif text-2xl font-bold">Latest stories</h2>
                <Link to="/search" className="text-sm font-medium text-brand-700 hover:underline">Browse all</Link>
              </div>
              {latest.isLoading && [0, 1, 2, 3].map((n) => <BlogRowSkeleton key={n} />)}
              {latest.isError && <SectionError error={latest.error} onRetry={latest.refetch} />}
              {latest.isSuccess && latestPosts.length === 0 && (
                <EmptyState
                  title="No stories yet"
                  message="Be the first to publish something."
                  action={<Button as={Link} to="/write">Write a story</Button>}
                />
              )}
              <div>
                {latestPosts.map((blog) => (
                  <BlogCard key={blog.id} blog={blog} variant="row" />
                ))}
              </div>
            </section>
          </div>

          <aside aria-labelledby="trending-heading" className="lg:sticky lg:top-24 lg:self-start">
            <SectionHeader title="Trending" />
            <h2 id="trending-heading" className="sr-only">Trending stories</h2>
            {trending.isLoading && (
              <div className="space-y-5">
                {[0, 1, 2].map((n) => (
                  <Skeleton key={n} className="h-16 w-full" />
                ))}
              </div>
            )}
            {trending.isError && <SectionError error={trending.error} onRetry={trending.refetch} />}
            {trendingPosts.length > 0 && <TrendingList blogs={trendingPosts} />}
            {trending.isSuccess && trendingPosts.length === 0 && (
              <p className="text-sm text-zinc-500">Nothing is trending yet.</p>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}