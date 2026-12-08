import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { Quote, UserRound } from "lucide-react";

import { useBlog, useRelated } from "@/queries/blogs";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { displayName } from "@/lib/user";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import ErrorState from "@/components/feedback/ErrorState";
import ArticleActions from "@/components/blog/ArticleActions";
import ArticleContent from "@/components/blog/ArticleContent";
import AuthorLine from "@/components/blog/AuthorLine";
import BlogCard from "@/components/blog/BlogCard";
import CommentSection from "@/components/comments/CommentSection";
import { cx } from "@/lib/utils";

/* ------------------------------ Author card ------------------------------- */

function AuthorCard({ author }) {
  const hasName = Boolean(author?.firstName || author?.username);
  if (!hasName) return null;

  return (
    <aside
      className={cx(
        "mt-10 flex items-start gap-4 rounded-2xl border p-5 sm:items-center",
        "border-stone-200 bg-stone-50/60",
        "dark:border-stone-800 dark:bg-stone-900/40"
      )}
    >
      <Avatar user={author} size="lg" />

      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
          <Quote className="size-3" aria-hidden="true" />
          Written by
        </p>

        {author.username ? (
          <Link
            to={`/u/${author.username}`}
            className={cx(
              "mt-0.5 block truncate rounded-sm font-serif text-lg font-bold text-stone-900",
              "transition-colors hover:text-emerald-700",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
              "dark:text-stone-50 dark:hover:text-emerald-400 dark:focus-visible:ring-offset-stone-900",
              "motion-reduce:transition-none"
            )}
          >
            {displayName(author)}
          </Link>
        ) : (
          <p className="mt-0.5 truncate font-serif text-lg font-bold text-stone-900 dark:text-stone-50">
            {displayName(author)}
          </p>
        )}

        {(author.headline || author.bio) && (
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            {author.headline || author.bio}
          </p>
        )}
      </div>
    </aside>
  );
}

/* ------------------------------ Loading story ----------------------------- */

function LoadingStory() {
  return (
    <div
      className="mx-auto max-w-3xl space-y-4 px-4 py-10"
      aria-busy="true"
      aria-label="Loading story"
    >
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-10 w-full sm:h-12" />
      <Skeleton className="h-10 w-2/3 sm:h-12" />
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

/* -------------------------------- Blog detail ----------------------------- */

export default function BlogDetail() {
  const { slug } = useParams();
  const { data: blog, isLoading, isError, error, refetch } = useBlog(slug);
  const related = useRelated(blog?.id);

  useDocumentTitle(blog?.title);

  // Start at the top when moving from one story to another
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  /* -------------------------------- States -------------------------------- */

  if (isLoading) return <LoadingStory />;

  if (isError) {
    if (error?.status === 404) {
      return (
        <div className="mx-auto max-w-xl px-4 py-16">
          <EmptyState
            icon={UserRound}
            title="This story isn't available"
            message="It may have been unpublished, removed, or moved."
            action={
              <Button as={Link} to="/search">
                Explore other stories
              </Button>
            }
          />
        </div>
      );
    }
    return <ErrorState message={error?.message} onRetry={refetch} />;
  }

  const relatedPosts = (related.data ?? []).filter(
    (post) => post.id !== blog.id
  );

  /* -------------------------------- Render ------------------------------- */

  return (
    <>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <article>
          {/* Categories */}
          {blog.categories?.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Categories">
              {blog.categories.map((category) => (
                <li key={category.id ?? category.slug}>
                  <Link
                    to={
                      category.slug
                        ? `/search?category=${encodeURIComponent(category.slug)}`
                        : "/search"
                    }
                    className={cx(
                      "inline-block rounded-full px-3 py-1 text-xs font-semibold",
                      "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
                      "dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20",
                      "transition-colors duration-150 motion-reduce:transition-none",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                      "dark:focus-visible:ring-offset-stone-950"
                    )}
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {/* Title + description */}
          <h1 className="mt-4 font-serif text-3xl font-bold leading-tight tracking-tight text-stone-900 sm:text-5xl dark:text-stone-50">
            {blog.title}
          </h1>

          {blog.description && (
            <p className="mt-4 text-lg leading-relaxed text-stone-600 sm:text-xl dark:text-stone-400">
              {blog.description}
            </p>
          )}

          {/* Author + actions */}
          <AuthorLine blog={blog} size="md" className="mt-6" />

          <div className="mt-6">
            <ArticleActions blog={blog} />
          </div>

          {/* Cover */}
          {blog.coverUrl && (
            <img
              src={blog.coverUrl}
              alt=""
              loading="eager"
              decoding="async"
              className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover"
            />
          )}

          {/* Content */}
          <div className="mt-8">
            <ArticleContent html={blog.content} />
          </div>

          {/* Tags */}
          {blog.tags?.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-2" aria-label="Tags">
              {blog.tags.map((tag) => (
                <li key={tag}>
                  <Link
                    to={`/search?tag=${encodeURIComponent(tag)}`}
                    className={cx(
                      "inline-block rounded-full px-3 py-1 text-sm",
                      "bg-stone-100 text-stone-700 hover:bg-stone-200 hover:text-stone-900",
                      "dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700 dark:hover:text-stone-100",
                      "transition-colors duration-150 motion-reduce:transition-none",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                      "dark:focus-visible:ring-offset-stone-950"
                    )}
                  >
                    #{tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </article>

        <AuthorCard author={blog.author} />
        <CommentSection blog={blog} />
      </div>

      {/* Related stories */}
      {relatedPosts.length > 0 && (
        <section
          aria-labelledby="related-heading"
          className="border-t border-stone-200 bg-stone-50 dark:border-stone-800 dark:bg-stone-950"
        >
          <div className="mx-auto max-w-5xl px-4 py-10">
            <h2
              id="related-heading"
              className="mb-6 font-serif text-2xl font-bold text-stone-900 dark:text-stone-50"
            >
              More to read
            </h2>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPosts.slice(0, 3).map((post) => (
                <BlogCard key={post.id} blog={post} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}