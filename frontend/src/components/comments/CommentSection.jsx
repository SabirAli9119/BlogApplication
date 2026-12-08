import { MessageSquare } from "lucide-react";

import { useComments } from "@/queries/comments";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import CommentForm from "./CommentForm";
import CommentItem from "./CommentItem";
import { cx } from "@/lib/utils";

export default function CommentSection({ blog }) {
  const comments = useComments(blog.id);
  const items = comments.data?.pages.flatMap((page) => page.items) ?? [];
  const count = blog.comments ?? items.length;

  return (
    <section
      id="comments"
      aria-labelledby="comments-heading"
      className="mt-12 scroll-mt-24"
    >
      {/* Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2
          id="comments-heading"
          className="flex items-center gap-2 font-serif text-2xl font-bold text-stone-900 dark:text-stone-50"
        >
          <MessageSquare
            className="size-5 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          Comments
        </h2>
        <span className="text-sm font-medium text-stone-500 dark:text-stone-400">
          {count > 0 ? `${count} ${count === 1 ? "response" : "responses"}` : "Be the first to respond"}
        </span>
      </div>

      {/* Compose */}
      <div className="mt-4">
        <CommentForm blogId={blog.id} />
      </div>

      <div className="mt-6">
        {/* Loading */}
        {comments.isLoading && (
          <div className="space-y-4" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="size-8 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {comments.isError && (
          <Alert tone="error">
            <span className="flex flex-wrap items-center gap-2">
              {comments.error.message}
              <button
                type="button"
                onClick={() => comments.refetch()}
                className={cx(
                  "rounded-md px-2 py-0.5 font-medium",
                  "text-emerald-700 underline decoration-emerald-700/30 underline-offset-2",
                  "transition-colors hover:bg-emerald-50 hover:decoration-emerald-700",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                  "dark:text-emerald-400 dark:decoration-emerald-400/30 dark:hover:bg-emerald-500/10 dark:focus-visible:ring-offset-stone-900",
                  "motion-reduce:transition-none"
                )}
              >
                Try again
              </button>
            </span>
          </Alert>
        )}

        {/* Empty */}
        {comments.isSuccess && items.length === 0 && (
          <div
            className={cx(
              "flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-8 text-center",
              "border-stone-200 bg-stone-50/60",
              "dark:border-stone-700 dark:bg-stone-900/40"
            )}
          >
            <span className="flex size-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <MessageSquare className="size-5" aria-hidden="true" />
            </span>
            <p className="text-sm font-medium text-stone-700 dark:text-stone-200">
              No comments yet
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Be the first to share your thoughts.
            </p>
          </div>
        )}

        {/* List */}
        {items.length > 0 && (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {items.map((comment) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                blogId={blog.id}
              />
            ))}
          </ul>
        )}

        {/* Pagination */}
        {comments.hasNextPage && (
          <div className="mt-4 flex justify-center">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => comments.fetchNextPage()}
              loading={comments.isFetchingNextPage}
            >
              Load more comments
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}