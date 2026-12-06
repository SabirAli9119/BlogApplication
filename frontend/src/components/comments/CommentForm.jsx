import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useAddComment } from "@/queries/comments";
import Button from "@/components/ui/Button";
import TextareaField from "@/components/forms/TextareaField";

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
  const [content, setContent] = useState("");
  const [error, setError] = useState(null);

  if (!user) {
    return (
      <p className="text-sm text-zinc-600">
        <Link to="/login" state={{ from: location }} className="font-medium text-brand-700 hover:underline">
          Log in
        </Link>{" "}
        to join the conversation.
      </p>
    );
  }

  const submit = (event) => {
    event.preventDefault();
    const text = content.trim();
    if (!text) {
      setError("Write something first.");
      return;
    }
    setError(null);
    add.mutate(
      { content: text, parentId },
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
    <form onSubmit={submit} noValidate className="space-y-2">
      <TextareaField
        label={parentId ? "Your reply" : "Your comment"}
        rows={parentId ? 2 : 3}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        error={error}
      />
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="sm" loading={add.isPending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}