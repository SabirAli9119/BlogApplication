import { useLocation, useNavigate } from "react-router-dom";
import { Bookmark, Heart, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useToggleBookmark, useToggleLike } from "@/queries/social";
import { formatCount } from "@/lib/format";
import { cx } from "@/lib/utils";

const buttonClass =
  "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-zinc-600 transition-colors hover:bg-zinc-100 disabled:opacity-60";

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
      toast.success("Link copied");
    } catch (error) {
      if (error?.name !== "AbortError") toast.error("Couldn't share this link.");
    }
  };

  return (
    <div className="flex items-center justify-between border-y py-2">
      <div className="flex items-center">
        <button type="button" onClick={onLike} disabled={like.isPending} aria-pressed={blog.liked} className={buttonClass}>
          <Heart aria-hidden="true" className={cx("size-5", blog.liked && "fill-red-500 text-red-500")} />
          {formatCount(blog.likes)}
          <span className="sr-only">{blog.liked ? "likes. You liked this story" : "likes. Like this story"}</span>
        </button>
        <a href="#comments" className={buttonClass}>
          <MessageCircle aria-hidden="true" className="size-5" />
          {formatCount(blog.comments)}
          <span className="sr-only">comments</span>
        </a>
      </div>
      <div className="flex items-center">
        <button type="button" onClick={onBookmark} disabled={bookmark.isPending} aria-pressed={blog.bookmarked} className={buttonClass}>
          <Bookmark aria-hidden="true" className={cx("size-5", blog.bookmarked && "fill-zinc-900 text-zinc-900")} />
          <span className="sr-only">{blog.bookmarked ? "Remove bookmark" : "Bookmark this story"}</span>
        </button>
        <button type="button" onClick={onShare} className={buttonClass}>
          <Share2 aria-hidden="true" className="size-5" />
          <span className="sr-only">Share this story</span>
        </button>
      </div>
    </div>
  );
}