import { Link } from "react-router-dom";
import { Heart, MessageCircle } from "lucide-react";

import AuthorLine from "./AuthorLine";
import Skeleton from "@/components/ui/Skeleton";
import { formatCount } from "@/lib/format";
import { cx } from "@/lib/utils";

/* ---------------------------------- Cover --------------------------------- */

function Cover({ blog, className }) {
  if (blog.coverUrl) {
    return (
      <div
        className={cx(
          "group/cover relative overflow-hidden bg-stone-100 dark:bg-stone-800",
          className
        )}
      >
        <img
          src={blog.coverUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className={cx(
            "h-full w-full object-cover",
            "transition-transform duration-700 ease-out",
            "group-hover/cover:scale-105",
            "motion-reduce:transition-none motion-reduce:group-hover/cover:scale-100"
          )}
        />

        <div
          aria-hidden="true"
          className={cx(
            "pointer-events-none absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent",
            "opacity-0 transition-opacity duration-500",
            "group-hover/cover:opacity-100 motion-reduce:transition-none"
          )}
        />
      </div>
    );
  }

  const initial = (blog.title ?? "?").trim().charAt(0).toUpperCase();

  return (
    <div
      aria-hidden="true"
      className={cx(
        "relative overflow-hidden",
        "bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50",
        "dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-cyan-950/40",
        className
      )}
    >
      <div className="absolute -right-8 -top-8 size-24 rounded-full bg-emerald-300/20 blur-2xl dark:bg-emerald-700/20" />
      <div className="absolute -bottom-10 -left-8 size-28 rounded-full bg-cyan-300/20 blur-2xl dark:bg-cyan-700/20" />

      <span
        className={cx(
          "absolute inset-0 flex items-center justify-center",
          "font-serif text-5xl font-bold text-emerald-700/40 dark:text-emerald-400/30",
          "select-none"
        )}
      >
        {initial}
      </span>
    </div>
  );
}

/* ---------------------------------- Stats --------------------------------- */

function Stats({ blog }) {
  return (
    <p
      className="flex items-center gap-4 text-xs font-medium text-stone-600 dark:text-stone-400"
      aria-label={`${formatCount(blog.likes)} likes, ${formatCount(blog.comments)} comments`}
    >
      <span className="inline-flex items-center gap-1">
        <Heart aria-hidden="true" className="size-3.5" />
        <span className="tabular-nums">{formatCount(blog.likes)}</span>
      </span>

      <span className="inline-flex items-center gap-1">
        <MessageCircle aria-hidden="true" className="size-3.5" />
        <span className="tabular-nums">{formatCount(blog.comments)}</span>
      </span>
    </p>
  );
}

/* ------------------------------ Category badge ---------------------------- */

function CategoryBadge({ blog }) {
  const category = blog.categories?.[0];
  if (!category) return null;

  return (
    <span
      className={cx(
        "inline-flex w-fit items-center rounded-full px-2.5 py-0.5",
        "border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700",
        "dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
      )}
    >
      {category.name}
    </span>
  );
}

/* ------------------------------- Blog card -------------------------------- */

export default function BlogCard({ blog, variant = "default" }) {
  const to = `/blog/${blog.slug}`;

  const titleLink = (
    <Link
      to={to}
      className={cx(
        "after:absolute after:inset-0 after:z-10 after:rounded-[inherit]",
        "text-stone-900 transition-colors duration-200 motion-reduce:transition-none",
        "hover:text-emerald-700 dark:text-stone-50 dark:hover:text-emerald-400",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
      )}
    >
      {blog.title}
    </Link>
  );

  /* ------------------------------ Row variant ----------------------------- */
  if (variant === "row") {
    return (
      <article
        className={cx(
          "group relative flex gap-4 overflow-hidden",
          "border-b border-stone-200 px-3 py-5",
          "transition-colors duration-200 hover:bg-stone-50/70",
          "sm:gap-6 sm:px-4",
          "dark:border-stone-800 dark:hover:bg-stone-900/40",
          "motion-reduce:transition-none"
        )}
      >
        <div className="min-w-0 flex-1">
          <AuthorLine blog={blog} showMeta={false} />

          <h3 className="mt-2 font-serif text-lg font-bold leading-snug text-stone-900 dark:text-stone-50 sm:text-xl">
            {titleLink}
          </h3>

          {blog.description && (
            <p className="mt-2 hidden line-clamp-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400 sm:block">
              {blog.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <CategoryBadge blog={blog} />

            {blog.readingTime && (
              <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
                {blog.readingTime} min read
              </span>
            )}

            <Stats blog={blog} />
          </div>
        </div>

        <div className="relative z-0 shrink-0 overflow-hidden rounded-xl">
          <Cover blog={blog} className="h-24 w-24 rounded-xl sm:h-28 sm:w-40" />
        </div>
      </article>
    );
  }

  /* ---------------------------- Featured variant -------------------------- */
  if (variant === "featured") {
    return (
      <article
        className={cx(
          "group relative grid overflow-hidden rounded-3xl",
          "border border-stone-200 bg-white shadow-sm",
          "transition-shadow duration-300 hover:shadow-lg",
          "lg:grid-cols-2",
          "dark:border-stone-800 dark:bg-stone-900 dark:hover:shadow-black/30",
          "motion-reduce:transition-none"
        )}
      >
        <div className="relative overflow-hidden">
          <Cover
            blog={blog}
            className="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-80"
          />
        </div>

        <div className="relative z-0 flex flex-col justify-center gap-4 p-5 sm:p-8 lg:p-10">
          <CategoryBadge blog={blog} />

          <h3 className="font-serif text-xl font-bold leading-tight tracking-tight text-stone-900 dark:text-stone-50 sm:text-3xl">
            {titleLink}
          </h3>

          {blog.description && (
            <p className="line-clamp-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400 sm:text-base">
              {blog.description}
            </p>
          )}

          <div className="mt-2">
            <AuthorLine blog={blog} />
          </div>
        </div>
      </article>
    );
  }

  /* ----------------------------- Default variant -------------------------- */
  return (
    <article
      className={cx(
        "group relative flex flex-col overflow-hidden rounded-2xl",
        "border border-stone-200 bg-white shadow-sm",
        "transition-shadow duration-300 hover:shadow-md",
        "dark:border-stone-800 dark:bg-stone-900 dark:hover:shadow-black/30",
        "motion-reduce:transition-none"
      )}
    >
      <div className="relative overflow-hidden">
        <Cover blog={blog} className="aspect-[16/9]" />
      </div>

      <div className="relative z-0 flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <CategoryBadge blog={blog} />

        <h3 className="font-serif text-base font-bold leading-snug tracking-tight text-stone-900 dark:text-stone-50 sm:text-lg">
          {titleLink}
        </h3>

        {blog.description && (
          <p className="line-clamp-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            {blog.description}
          </p>
        )}

        <div className="mt-auto border-t border-stone-200 pt-4 dark:border-stone-800">
          <AuthorLine blog={blog} />
        </div>
      </div>
    </article>
  );
}

/* -------------------------------- Skeletons ------------------------------- */

export function BlogCardSkeleton() {
  return (
    <div
      className={cx(
        "overflow-hidden rounded-2xl border",
        "border-stone-200 bg-white",
        "dark:border-stone-800 dark:bg-stone-900"
      )}
      aria-hidden="true"
    >
      <Skeleton className="aspect-[16/9] w-full rounded-none" />

      <div className="space-y-4 p-4 sm:p-5">
        <Skeleton className="h-5 w-1/4 rounded-full" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <div className="flex items-center gap-3 border-t border-stone-200 pt-4 dark:border-stone-800">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
    </div>
  );
}

export function BlogRowSkeleton() {
  return (
    <div
      className={cx(
        "flex gap-4 border-b py-5 sm:gap-6",
        "border-stone-200 dark:border-stone-800"
      )}
      aria-hidden="true"
    >
      <div className="flex-1 space-y-3">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-6 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-1/4" />
      </div>

      <Skeleton className="h-24 w-24 shrink-0 rounded-xl sm:h-28 sm:w-40" />
    </div>
  );
}