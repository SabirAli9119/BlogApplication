import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  CornerDownRight,
  Trash2,
  MessageSquare,
} from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useDeleteComment, useReplies } from "@/queries/comments";
import { idOf } from "@/lib/normalize";
import { displayName } from "@/lib/user";
import { pluralize, timeAgo } from "@/lib/format";
import Avatar from "@/components/ui/Avatar";
import Skeleton from "@/components/ui/Skeleton";
import CommentForm from "./CommentForm";
import { cx } from "@/lib/utils";

/* --------------------------------- Replies -------------------------------- */

function Replies({ commentId, blogId }) {
  const replies = useReplies(commentId, true);
  const items = replies.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="mt-3 border-l-2 border-stone-200 pl-4 dark:border-stone-700">
      {replies.isLoading && (
        <div className="space-y-3 py-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-5/6" />
        </div>
      )}

      {replies.isError && (
        <p
          role="alert"
          className="py-2 text-sm text-rose-600 dark:text-rose-400"
        >
          {replies.error.message}
        </p>
      )}

      {items.length > 0 && (
        <ul className="divide-y divide-stone-100 dark:divide-stone-800">
          {items.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              blogId={blogId}
              topLevelId={commentId}
              isReply
            />
          ))}
        </ul>
      )}

      {replies.hasNextPage && (
        <button
          type="button"
          onClick={() => replies.fetchNextPage()}
          disabled={replies.isFetchingNextPage}
          className={cx(
            "mt-1 inline-flex items-center gap-1 rounded-md py-2 text-sm font-medium",
            "text-emerald-700 transition-colors hover:text-emerald-800",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
            "disabled:opacity-60",
            "dark:text-emerald-400 dark:hover:text-emerald-300 dark:focus-visible:ring-offset-stone-900",
            "motion-reduce:transition-none"
          )}
        >
          {replies.isFetchingNextPage ? "Loading…" : "Show more replies"}
        </button>
      )}
    </div>
  );
}

/* ------------------------------- Comment item ----------------------------- */

export default function CommentItem({
  comment,
  blogId,
  topLevelId,
  isReply = false,
}) {
  const { user } = useAuth();
  const [showReplies, setShowReplies] = useState(false);
  const [replying, setReplying] = useState(false);
  const remove = useDeleteComment(blogId);

  const author = comment.author;
  const isOwner =
    Boolean(user) && Boolean(author.id) && idOf(user) === author.id;
  const hasName = Boolean(author.firstName || author.username);
  const name = hasName ? displayName(author) : "Former member";

  const onDelete = () => {
    if (window.confirm("Delete this comment? This can't be undone.")) {
      remove.mutate(comment.id);
    }
  };

  const replyCount = comment.replyCount ?? 0;

  return (
    <li
      className={cx(
        "py-4",
        isReply && "border-none" // replies are separated by the parent <ul>'s divide
      )}
    >
      <div className="flex gap-3">
        <Avatar user={author} size="sm" />

        <div className="min-w-0 flex-1">
          {/* Header */}
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
            {author.username ? (
              <Link
                to={`/u/${author.username}`}
                className="rounded-sm font-semibold text-stone-900 transition-colors hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:text-stone-50 dark:hover:text-emerald-400 dark:focus-visible:ring-offset-stone-900"
              >
                {name}
              </Link>
            ) : (
              <span className="font-semibold text-stone-900 dark:text-stone-50">
                {name}
              </span>
            )}

            <span className="text-xs text-stone-500 dark:text-stone-400">
              {timeAgo(comment.createdAt)}
            </span>
          </div>

          {/* Body */}
          {comment.isDeleted ? (
            <p className="mt-1 text-sm italic text-stone-400 dark:text-stone-500">
              This comment was removed.
            </p>
          ) : (
            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-stone-700 dark:text-stone-300">
              {comment.content}
            </p>
          )}

          {/* Actions */}
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
            {user && !comment.isDeleted && (
              <button
                type="button"
                onClick={() => setReplying((v) => !v)}
                aria-expanded={replying}
                className={cx(
                  "inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium",
                  "text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                  "dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100 dark:focus-visible:ring-offset-stone-900",
                  "motion-reduce:transition-none"
                )}
              >
                <CornerDownRight className="size-3" aria-hidden="true" />
                Reply
              </button>
            )}

            {!isReply && replyCount > 0 && (
              <button
                type="button"
                onClick={() => setShowReplies((v) => !v)}
                aria-expanded={showReplies}
                className={cx(
                  "inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium",
                  "text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                  "dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100 dark:focus-visible:ring-offset-stone-900",
                  "motion-reduce:transition-none"
                )}
              >
                <MessageSquare className="size-3" aria-hidden="true" />
                {showReplies
                  ? "Hide replies"
                  : `${replyCount} ${pluralize(replyCount, "reply", "replies")}`}
                {showReplies ? (
                  <ChevronUp className="size-3" aria-hidden="true" />
                ) : (
                  <ChevronDown className="size-3" aria-hidden="true" />
                )}
              </button>
            )}

            {isOwner && !comment.isDeleted && (
              <button
                type="button"
                onClick={onDelete}
                disabled={remove.isPending}
                className={cx(
                  "inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium",
                  "text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2",
                  "disabled:opacity-60",
                  "dark:text-rose-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300 dark:focus-visible:ring-offset-stone-900",
                  "motion-reduce:transition-none"
                )}
              >
                <Trash2 className="size-3" aria-hidden="true" />
                Delete
              </button>
            )}
          </div>

          {/* Reply form */}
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

          {/* Replies */}
          {!isReply && showReplies && (
            <Replies commentId={comment.id} blogId={blogId} />
          )}
        </div>
      </div>
    </li>
  );
}