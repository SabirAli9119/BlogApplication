import { useId, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MessageSquare, LogIn } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useAddComment } from "@/queries/comments";
import Button from "@/components/ui/Button";
import TextareaField from "@/components/forms/TextareaField";
import { cx } from "@/lib/utils";

const MAX_LENGTH = 1000;

export default function CommentForm({
  blogId,
  parentId,
  placeholder = "Share your thoughts…",
  submitLabel = "Post comment",
  autoFocus = false,
  onDone,
  onCancel,
}) {
  const { user } = useAuth();
  const location = useLocation();
  const add = useAddComment(blogId);
  const textareaId = useId();
  const [content, setContent] = useState("");
  const [error, setError] = useState(null);

  /* ------------------------------ Logged out ------------------------------ */
  if (!user) {
    return (
      <div
        className={cx(
          "flex flex-col gap-3 rounded-xl border p-4",
          "border-stone-200 bg-stone-50/60",
          "dark:border-stone-800 dark:bg-stone-900/40",
          "sm:flex-row sm:items-center sm:justify-between"
        )}
      >
        <p className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300">
          <MessageSquare className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          Join the conversation
        </p>

        <Link
          to="/login"
          state={{ from: location }}
          className={cx(
            "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2",
            "text-sm font-semibold text-white",
            "bg-emerald-600 transition-colors hover:bg-emerald-700",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
            "dark:focus-visible:ring-offset-stone-900"
          )}
        >
          <LogIn className="size-4" aria-hidden="true" />
          Log in to comment
        </Link>
      </div>
    );
  }

  /* ------------------------------- Submitted ------------------------------ */

  const trimmed = content.trim();
  const isOverLimit = content.length > MAX_LENGTH;
  const nearLimit = content.length > MAX_LENGTH * 0.85;

  const submit = (event) => {
    event.preventDefault();

    if (!trimmed) {
      setError("Write something first.");
      return;
    }
    if (isOverLimit) {
      setError(`Please keep it under ${MAX_LENGTH} characters.`);
      return;
    }

    setError(null);

    add.mutate(
      { content: trimmed, parentId },
      {
        onSuccess: () => {
          setContent("");
          onDone?.();
        },
        onError: (err) => setError(err.message),
      }
    );
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <TextareaField
        id={textareaId}
        label={parentId ? "Your reply" : "Your comment"}
        rows={parentId ? 2 : 3}
        value={content}
        onChange={(event) => {
          setContent(event.target.value);
          if (error) setError(null);
        }}
        placeholder={placeholder}
        autoFocus={autoFocus}
        error={error}
        maxLength={MAX_LENGTH}
        aria-describedby={`${textareaId}-count`}
      />

      {/* Counter + actions */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span
          id={`${textareaId}-count`}
          aria-live="polite"
          aria-atomic="true"
          className={cx(
            "text-[11px] font-medium tabular-nums transition-colors motion-reduce:transition-none",
            isOverLimit
              ? "text-rose-600 dark:text-rose-400"
              : nearLimit
                ? "text-amber-600 dark:text-amber-400"
                : "text-stone-400 dark:text-stone-500"
          )}
        >
          {content.length} / {MAX_LENGTH}
        </span>

        <div className="flex justify-end gap-2 sm:justify-normal">
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancel}
              disabled={add.isPending}
            >
              Cancel
            </Button>
          )}
          <Button
            type="submit"
            size="sm"
            loading={add.isPending}
            disabled={!trimmed || isOverLimit}
          >
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}