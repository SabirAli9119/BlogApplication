import { Link } from "react-router-dom";
import Avatar from "@/components/ui/Avatar";
import { displayName } from "@/lib/user";
import { formatDate } from "@/lib/format";
import { cx } from "@/lib/utils";

export default function AuthorLine({ blog, size = "sm", showMeta = true, className }) {
  const { author } = blog;
  const hasName = Boolean(author.firstName || author.username);
  const name = hasName ? displayName(author) : "Unknown author";
  const meta = [formatDate(blog.publishedAt), blog.readingTime && `${blog.readingTime} min read`]
    .filter(Boolean)
    .join(" · ");

  const nameElement = author.username ? (
    // "relative z-10" keeps this link clickable above a card's whole-card link
    <Link to={`/u/${author.username}`} className="relative z-10 font-medium hover:underline">
      {name}
    </Link>
  ) : (
    <span className="font-medium">{name}</span>
  );

  return (
    <div className={cx("flex items-center gap-2.5 text-sm", className)}>
      <Avatar user={author} size={size} />
      <div className="min-w-0">
        <p className="truncate">{nameElement}</p>
        {showMeta && meta && <p className="truncate text-xs text-zinc-500">{meta}</p>}
      </div>
    </div>
  );
}