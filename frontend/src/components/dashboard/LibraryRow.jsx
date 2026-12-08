import { Link } from "react-router-dom";
import { Clock3 } from "lucide-react";

import AuthorLine from "@/components/blog/AuthorLine";
import Button from "@/components/ui/Button";
import { cx } from "@/lib/utils";

export default function LibraryRow({
  blog,
  note,
  actionLabel,
  onAction,
  busy,
}) {
  return (
    <li
      className={cx(
        "group flex flex-wrap items-start gap-4 py-5",
        "border-b border-stone-100 last:border-0 dark:border-stone-800"
      )}
    >
      {/* Content */}
      <div className="min-w-0 flex-1">
        <AuthorLine blog={blog} showMeta={false} />

        <h3 className="mt-2 font-serif text-base font-bold leading-snug text-stone-900 dark:text-stone-50 sm:text-lg">
          <Link
            to={`/blog/${blog.slug}`}
            className={cx(
              "rounded-sm transition-colors duration-150 motion-reduce:transition-none",
              "hover:text-emerald-700 dark:hover:text-emerald-400",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
              "dark:focus-visible:ring-offset-stone-900"
            )}
          >
            {blog.title}
          </Link>
        </h3>

        {blog.description && (
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            {blog.description}
          </p>
        )}

        {(note || blog.readingTime) && (
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
            {note && <span>{note}</span>}
            {note && blog.readingTime && (
              <span aria-hidden="true" className="text-stone-300 dark:text-stone-600">
                ·
              </span>
            )}
            {blog.readingTime && (
              <span className="inline-flex items-center gap-1">
                <Clock3 className="size-3" aria-hidden="true" />
                {blog.readingTime} min read
              </span>
            )}
          </p>
        )}
      </div>

      {/* Action */}
      <Button
        variant="ghost"
        size="sm"
        disabled={busy}
        onClick={() => onAction(blog)}
        className={cx(
          "shrink-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700",
          "dark:text-rose-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
        )}
      >
        {actionLabel}
      </Button>
    </li>
  );
}