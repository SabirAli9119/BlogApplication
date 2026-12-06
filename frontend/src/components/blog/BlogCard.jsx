import { Link } from "react-router-dom";
import { MessageCircle, Heart } from "lucide-react";
import AuthorLine from "./AuthorLine";
import Skeleton from "@/components/ui/Skeleton";
import { formatCount } from "@/lib/format";
import { cx } from "@/lib/utils";

function Cover({ blog, className }) {
  if (blog.coverUrl) {
    return <img src={blog.coverUrl} alt="" loading="lazy" className={cx("w-full object-cover", className)} />;
  }
  return <div aria-hidden="true" className={cx("w-full bg-linear-to-br from-brand-100 to-brand-200", className)} />;
}

function Stats({ blog }) {
  return (
    <p className="flex items-center gap-3 text-xs text-zinc-500">
      <span className="inline-flex items-center gap-1">
        <Heart aria-hidden="true" className="size-3.5" />
        {formatCount(blog.likes)}
        <span className="sr-only">likes</span>
      </span>
      <span className="inline-flex items-center gap-1">
        <MessageCircle aria-hidden="true" className="size-3.5" />
        {formatCount(blog.comments)}
        <span className="sr-only">comments</span>
      </span>
    </p>
  );
}

function CategoryBadge({ blog }) {
  const category = blog.categories[0];
  if (!category) return null;
  return <span className="inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">{category.name}</span>;
}

export default function BlogCard({ blog, variant = "default" }) {
  const to = `/blog/${blog.slug}`;
  // after:absolute after:inset-0 stretches this link over the whole card
  const titleLink = (
    <Link to={to} className="after:absolute after:inset-0 hover:underline">
      {blog.title}
    </Link>
  );

  if (variant === "row") {
    return (
      <article className="relative flex gap-4 border-b py-5 last:border-b-0 sm:gap-6">
        <div className="min-w-0 flex-1">
          <AuthorLine blog={blog} showMeta={false} />
          <h3 className="mt-2 font-serif text-lg font-bold leading-snug sm:text-xl">{titleLink}</h3>
          {blog.description && <p className="mt-1 line-clamp-2 hidden text-sm text-zinc-600 sm:block">{blog.description}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <CategoryBadge blog={blog} />
            <span className="text-xs text-zinc-500">{blog.readingTime ? `${blog.readingTime} min read` : ""}</span>
            <Stats blog={blog} />
          </div>
        </div>
        <Cover blog={blog} className="h-24 w-24 shrink-0 rounded-lg sm:h-28 sm:w-40" />
      </article>
    );
  }

  if (variant === "featured") {
    return (
      <article className="relative grid overflow-hidden rounded-2xl border bg-white transition-shadow hover:shadow-md lg:grid-cols-2">
        <Cover blog={blog} className="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-72" />
        <div className="flex flex-col justify-center gap-3 p-6 lg:p-10">
          <CategoryBadge blog={blog} />
          <h3 className="font-serif text-2xl font-bold leading-tight sm:text-3xl">{titleLink}</h3>
          {blog.description && <p className="line-clamp-3 text-zinc-600">{blog.description}</p>}
          <AuthorLine blog={blog} className="mt-2" />
        </div>
      </article>
    );
  }

  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl border bg-white transition-shadow hover:shadow-md">
      <Cover blog={blog} className="aspect-[16/9]" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <CategoryBadge blog={blog} />
        <h3 className="font-serif text-lg font-bold leading-snug">{titleLink}</h3>
        {blog.description && <p className="line-clamp-2 text-sm text-zinc-600">{blog.description}</p>}
        <AuthorLine blog={blog} className="mt-auto pt-3" />
      </div>
    </article>
  );
}

export function BlogCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-white">
      <Skeleton className="aspect-[16/9] w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-8 w-1/2" />
      </div>
    </div>
  );
}

export function BlogRowSkeleton() {
  return (
    <div className="flex gap-4 border-b py-5 sm:gap-6">
      <div className="flex-1 space-y-3">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-6 w-4/5" />
        <Skeleton className="h-4 w-full" />
      </div>
      <Skeleton className="h-24 w-24 shrink-0 sm:h-28 sm:w-40" />
    </div>
  );
}