import { Link } from "react-router-dom";
import { Clock3 } from "lucide-react";

import AuthorLine from "./AuthorLine";
import { cx } from "@/lib/utils";

export default function TrendingList({ blogs }) {
  if (!blogs?.length) return null;

  return (
    <ol className="space-y-1">
      {blogs.map((blog, index) => {
        const rank = String(index + 1).padStart(2, "0");

        return (
          <li
            key={blog.id}
            className={cx(
              "group relative flex gap-3 rounded-xl px-2 py-3 sm:gap-4",
              "transition-colors duration-200 motion-reduce:transition-none",
              "hover:bg-emerald-50/50 dark:hover:bg-emerald-500/5"
            )}
          >
            {/* Rank */}
            <span
              aria-hidden="true"
              className={cx(
                "shrink-0 select-none font-serif text-2xl font-bold leading-none tabular-nums sm:text-3xl",
                "text-stone-300 transition-colors duration-200 motion-reduce:transition-none",
                "group-hover:text-emerald-500 dark:text-stone-700 dark:group-hover:text-emerald-400"
              )}
            >
              {rank}
            </span>

            <div className="min-w-0 flex-1">
              <AuthorLine blog={blog} showMeta={false} />

              <h3 className="mt-1.5 font-serif text-base font-bold leading-snug text-stone-900 dark:text-stone-50">
                <Link
                  to={`/blog/${blog.slug}`}
                  className={cx(
                    "after:absolute after:inset-0 after:z-10 after:rounded-xl",
                    "transition-colors duration-150 motion-reduce:transition-none",
                    "hover:text-emerald-700 dark:hover:text-emerald-400",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
                    "focus-visible:ring-offset-2 dark:focus-visible:ring-offset-stone-900",
                    "after:content-['']"
                  )}
                >
                  {blog.title}
                </Link>
              </h3>

              {blog.readingTime && (
                <p className="mt-1 flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
                  <Clock3 className="size-3" aria-hidden="true" />
                  {blog.readingTime} min read
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}