import { useLocation, useNavigate } from "react-router-dom";
import { Bookmark, Heart, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useToggleBookmark, useToggleLike } from "@/queries/social";
import { formatCount } from "@/lib/format";
import { cx } from "@/lib/utils";

const buttonClass =
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-medium " +
  "text-stone-600 transition-colors duration-150 motion-reduce:transition-none " +
  "hover:bg-stone-100 active:bg-stone-200 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 " +
  "disabled:pointer-events-none disabled:opacity-60 " +
  "dark:text-stone-300 dark:hover:bg-stone-800 dark:active:bg-stone-700 " +
  "dark:focus-visible:ring-offset-stone-900";

const iconClass = "size-5 shrink-0";

export default function ArticleActions({ blog }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const like = useToggleLike();
  const bookmark = useToggleBookmark();

  const askToLogIn = () => {
    toast("Log in to do that.");
    navigate("/login", { state: { from: location } });
  };

  const onLike = () => {
    if (!user) return askToLogIn();
    like.mutate({ blogId: blog.id, liked: blog.liked });
  };

  const onBookmark = () => {
    if (!user) return askToLogIn();
    bookmark.mutate({ blogId: blog.id, bookmarked: blog.bookmarked });
  };

  const onShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: blog.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch (error) {
      if (error?.name !== "AbortError") toast.error("Couldn't share this link.");
    }
  };

  return (
    <div className="flex items-center justify-between gap-2 border-y border-stone-200 py-2 dark:border-stone-800">
      {/* Engagement */}
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={onLike}
          disabled={like.isPending}
          aria-pressed={blog.liked}
          className={cx(
            buttonClass,
            blog.liked && "text-rose-600 dark:text-rose-400"
          )}
        >
          <Heart
            aria-hidden="true"
            className={cx(
              iconClass,
              "transition-transform duration-150 motion-reduce:transition-none",
              blog.liked && "fill-rose-500 text-rose-500 scale-110"
            )}
          />
          <span className="tabular-nums">{formatCount(blog.likes)}</span>
          <span className="sr-only">
            {blog.liked ? "likes. You liked this story" : "likes. Like this story"}
          </span>
        </button>

        <a href="#comments" className={buttonClass}>
          <MessageCircle aria-hidden="true" className={iconClass} />
          <span className="tabular-nums">{formatCount(blog.comments)}</span>
          <span className="sr-only">comments</span>
        </a>
      </div>

      {/* Utilities */}
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={onBookmark}
          disabled={bookmark.isPending}
          aria-pressed={blog.bookmarked}
          className={cx(
            buttonClass,
            blog.bookmarked && "text-emerald-700 dark:text-emerald-400"
          )}
        >
          <Bookmark
            aria-hidden="true"
            className={cx(
              iconClass,
              "transition-transform duration-150 motion-reduce:transition-none",
              blog.bookmarked && "fill-emerald-600 text-emerald-600 scale-110 dark:fill-emerald-400 dark:text-emerald-400"
            )}
          />
          <span className="sr-only">
            {blog.bookmarked ? "Remove bookmark" : "Bookmark this story"}
          </span>
        </button>

        <button type="button" onClick={onShare} className={buttonClass}>
          <Share2 aria-hidden="true" className={iconClass} />
          <span className="sr-only">Share this story</span>
        </button>
      </div>
    </div>
  );
}