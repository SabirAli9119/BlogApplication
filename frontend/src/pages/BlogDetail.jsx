import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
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

function AuthorCard({ author }) {
  const hasName = Boolean(author.firstName || author.username);
  if (!hasName) return null;
  return (
    <aside className="mt-10 flex items-center gap-4 rounded-2xl border bg-zinc-50 p-5">
      <Avatar user={author} size="lg" />
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-zinc-500">Written by</p>
        {author.username ? (
          <Link to={`/u/${author.username}`} className="font-serif text-lg font-bold hover:underline">
            {displayName(author)}
          </Link>
        ) : (
          <p className="font-serif text-lg font-bold">{displayName(author)}</p>
        )}
        {(author.headline || author.bio) && (
          <p className="mt-1 line-clamp-2 text-sm text-zinc-600">{author.headline || author.bio}</p>
        )}
      </div>
    </aside>
  );
}

function LoadingStory() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-10" aria-busy="true">
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-2/3" />
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function BlogDetail() {
  const { slug } = useParams();
  const { data: blog, isLoading, isError, error, refetch } = useBlog(slug);
  const related = useRelated(blog?.id);
  useDocumentTitle(blog?.title);

  // start at the top when moving from one story to another
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (isLoading) return <LoadingStory />;

  if (isError) {
    if (error.status === 404) {
      return (
        <div className="mx-auto max-w-xl px-4 py-16">
          <EmptyState
            title="This story isn't available"
            message="It may have been unpublished, removed or moved."
            action={<Button as={Link} to="/search">Explore other stories</Button>}
          />
        </div>
      );
    }
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  const relatedPosts = (related.data ?? []).filter((post) => post.id !== blog.id);

  return (
    <>
      <div className="mx-auto max-w-3xl px-4 py-10">
        <article>
          {blog.categories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {blog.categories.map((category) => (
                <Link
                  key={category.id ?? category.slug}
                  to={category.slug ? `/search?category=${encodeURIComponent(category.slug)}` : "/search"}
                  className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 hover:bg-brand-100"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          )}

          <h1 className="mt-4 font-serif text-4xl font-bold leading-tight tracking-tight sm:text-5xl">{blog.title}</h1>
          {blog.description && <p className="mt-4 text-xl text-zinc-600">{blog.description}</p>}

          <AuthorLine blog={blog} size="md" className="mt-6" />
          <div className="mt-6">
            <ArticleActions blog={blog} />
          </div>

          {blog.coverUrl && <img src={blog.coverUrl} alt="" className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover" />}

          <div className="mt-8">
            <ArticleContent html={blog.content} />
          </div>

          {blog.tags.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-2" aria-label="Tags">
              {blog.tags.map((tag) => (
                <li key={tag}>
                  <Link
                    to={`/search?tag=${encodeURIComponent(tag)}`}
                    className="inline-block rounded-full bg-zinc-100 px-3 py-1 text-sm text-zinc-700 hover:bg-zinc-200"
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

      {relatedPosts.length > 0 && (
        <section aria-labelledby="related-heading" className="border-t bg-zinc-50">
          <div className="mx-auto max-w-5xl px-4 py-10">
            <h2 id="related-heading" className="mb-6 font-serif text-2xl font-bold">More to read</h2>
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