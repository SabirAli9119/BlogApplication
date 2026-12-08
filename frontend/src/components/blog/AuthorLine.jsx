import { Link } from "react-router-dom";
import { CalendarDays, Clock3, ArrowUpRight } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { displayName } from "@/lib/user";
import { formatDate } from "@/lib/format";
import { cx } from "@/lib/utils";

export default function AuthorLine({
  blog,
  size = "sm",
  showMeta = true,
  className,
}) {
  const { author = {} } = blog;

  const hasName = Boolean(author.firstName || author.username);
  const name = hasName ? displayName(author) : "Unknown author";

  const date = blog.publishedAt ? formatDate(blog.publishedAt) : null;

  const nameElement = author.username ? (
    <Link
      to={`/u/${author.username}`}
      className="
        relative z-10 inline-flex min-w-0 items-center gap-1 font-semibold
        text-stone-800 transition-colors duration-200 motion-reduce:transition-none
        hover:text-emerald-700 dark:text-stone-100 dark:hover:text-emerald-400
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500
        focus-visible:ring-offset-2 rounded-sm
      "
    >
      <span className="truncate">{name}</span>
      <ArrowUpRight
        aria-hidden="true"
        className="
          size-3.5 shrink-0 text-emerald-500 opacity-0 -translate-x-0.5 translate-y-0.5
          transition-all duration-200 motion-reduce:transition-none
          group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0
          group-focus-within:opacity-100
        "
      />
    </Link>
  ) : (
    <span className="truncate font-semibold text-stone-800 dark:text-stone-100">
      {name}
    </span>
  );

  return (
    <div
      className={cx(
        "group flex items-center gap-3 rounded-2xl p-2",
        "transition-colors duration-300 motion-reduce:transition-none",
        "hover:bg-emerald-50/60 dark:hover:bg-emerald-500/5",
        className
      )}
    >
      {/* Avatar with subtle emerald ring */}
      <div className="relative shrink-0">
        <div className="absolute -inset-0.5 rounded-full bg-gradient-to-br
          from-emerald-400 via-teal-400 to-cyan-500 opacity-60
          blur-[2px] transition-opacity duration-300 motion-reduce:transition-none
          group-hover:opacity-100"
        />

        <div className="relative rounded-full bg-white p-0.5 dark:bg-stone-900">
          <Avatar user={author} size={size} />
        </div>

        {/* Online dot — only render if we actually know the status */}
        {author.isOnline && (
          <span
            aria-label="Online"
            className="absolute bottom-0 right-0 size-3 rounded-full
              border-2 border-white bg-emerald-500 dark:border-stone-900"
          />
        )}
      </div>

      {/* Details */}
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1">{nameElement}</div>

        {showMeta && (date || blog.readingTime) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {date && (
              <span className="inline-flex items-center gap-1 rounded-full
                bg-stone-100 px-2 py-0.5 text-[11px] font-medium
                text-stone-600 transition-colors duration-200 motion-reduce:transition-none
                group-hover:bg-stone-200/70
                dark:bg-stone-800 dark:text-stone-300 dark:group-hover:bg-stone-700/70"
              >
                <CalendarDays className="size-3" aria-hidden="true" />
                <time dateTime={blog.publishedAt}>{date}</time>
              </span>
            )}

            {blog.readingTime && (
              <span className="inline-flex items-center gap-1 rounded-full
                bg-emerald-50 px-2 py-0.5 text-[11px] font-medium
                text-emerald-700 transition-colors duration-200 motion-reduce:transition-none
                group-hover:bg-emerald-100
                dark:bg-emerald-500/10 dark:text-emerald-300 dark:group-hover:bg-emerald-500/15"
              >
                <Clock3 className="size-3" aria-hidden="true" />
                {blog.readingTime} min read
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}