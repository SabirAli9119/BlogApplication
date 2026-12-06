import { useComments } from "@/queries/comments";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import CommentForm from "./CommentForm";
import CommentItem from "./CommentItem";

export default function CommentSection({ blog }) {
  const comments = useComments(blog.id);
  const items = comments.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section id="comments" aria-labelledby="comments-heading" className="mt-12 scroll-mt-24">
      <h2 id="comments-heading" className="font-serif text-2xl font-bold">
        Comments ({blog.comments})
      </h2>

      <div className="mt-4">
        <CommentForm blogId={blog.id} />
      </div>

      <div className="mt-6">
        {comments.isLoading && (
          <div className="space-y-4">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        )}
        {comments.isError && (
          <Alert tone="error">
            {comments.error.message}{" "}
            <button type="button" onClick={() => comments.refetch()} className="font-medium underline">Try again</button>
          </Alert>
        )}
        {comments.isSuccess && items.length === 0 && (
          <p className="text-sm text-zinc-500">No comments yet. Be the first to share your thoughts.</p>
        )}

        <ul className="divide-y">
          {items.map((comment) => (
            <CommentItem key={comment.id} comment={comment} blogId={blog.id} />
          ))}
        </ul>

        {comments.hasNextPage && (
          <div className="mt-4 text-center">
            <Button variant="secondary" onClick={() => comments.fetchNextPage()} loading={comments.isFetchingNextPage}>
              Load more comments
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}