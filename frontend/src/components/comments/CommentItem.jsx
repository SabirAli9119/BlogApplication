import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useDeleteComment, useReplies } from "@/queries/comments";
import { idOf } from "@/lib/normalize";
import { displayName } from "@/lib/user";
import { pluralize, timeAgo } from "@/lib/format";
import Avatar from "@/components/ui/Avatar";
import Skeleton from "@/components/ui/Skeleton";
import CommentForm from "./CommentForm";

function Replies({ commentId, blogId }) {
  const replies = useReplies(commentId, true);
  const items = replies.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="mt-2 border-l-2 pl-4">
      {replies.isLoading && <Skeleton className="my-3 h-12 w-full" />}
      {replies.isError && <p className="py-2 text-sm text-red-600">{replies.error.message}</p>}
      <ul className="divide-y">
        {items.map((reply) => (
          <CommentItem key={reply.id} comment={reply} blogId={blogId} topLevelId={commentId} isReply />
        ))}
      </ul>
      {replies.hasNextPage && (
        <button
          type="button"
          onClick={() => replies.fetchNextPage()}
          disabled={replies.isFetchingNextPage}
          className="py-2 text-sm font-medium text-brand-700 hover:underline disabled:opacity-60"
        >
          {replies.isFetchingNextPage ? "Loading…" : "Show more replies"}
        </button>
      )}
    </div>
  );
}

export default function CommentItem({ comment, blogId, topLevelId, isReply = false }) {
  const { user } = useAuth();
  const [showReplies, setShowReplies] = useState(false);
  const [replying, setReplying] = useState(false);
  const remove = useDeleteComment(blogId);

  const author = comment.author;
  const isOwner = Boolean(user) && Boolean(author.id) && idOf(user) === author.id;
  const hasName = Boolean(author.firstName || author.username);
  const name = hasName ? displayName(author) : "Former member";

  const onDelete = () => {
    if (window.confirm("Delete this comment?")) remove.mutate(comment.id);
  };

  const actionClass = "hover:text-zinc-900 hover:underline";

  return (
    <li className="py-4">
      <div className="flex gap-3">
        <Avatar user={author} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
            {author.username ? (
              <Link to={`/u/${author.username}`} className="font-medium hover:underline">{name}</Link>
            ) : (
              <span className="font-medium">{name}</span>
            )}
            <span className="text-xs text-zinc-500">{timeAgo(comment.createdAt)}</span>
          </div>

          {comment.isDeleted ? (
            <p className="mt-1 text-sm italic text-zinc-500">This comment was removed.</p>
          ) : (
            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-zinc-800">{comment.content}</p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-zinc-500">
            {user && !comment.isDeleted && (
              <button type="button" onClick={() => setReplying((value) => !value)} className={actionClass}>
                Reply
              </button>
            )}
            {!isReply && comment.replyCount > 0 && (
              <button type="button" onClick={() => setShowReplies((value) => !value)} className={actionClass} aria-expanded={showReplies}>
                {showReplies ? "Hide replies" : `View ${pluralize(comment.replyCount, "reply").replace("replys", "replies")}`}
              </button>
            )}
            {isOwner && !comment.isDeleted && (
              <button type="button" onClick={onDelete} disabled={remove.isPending} className="text-red-600 hover:underline disabled:opacity-60">
                Delete
              </button>
            )}
          </div>

          {replying && (
            <div className="mt-3">
              <CommentForm
                blogId={blogId}
                parentId={topLevelId ?? comment.id}
                placeholder="Write a reply…"
                submitLabel="Reply"
                autoFocus
                onDone={() => {
                  setReplying(false);
                  setShowReplies(true);
                }}
                onCancel={() => setReplying(false)}
              />
            </div>
          )}

          {!isReply && showReplies && <Replies commentId={comment.id} blogId={blogId} />}
        </div>
      </div>
    </li>
  );
}