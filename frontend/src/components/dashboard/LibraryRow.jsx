import { Link } from "react-router-dom";
import AuthorLine from "@/components/blog/AuthorLine";
import Button from "@/components/ui/Button";

export default function LibraryRow({ blog, note, actionLabel, onAction, busy }) {
  return (
    <li className="flex flex-wrap items-start gap-4 py-5">
      <div className="min-w-0 flex-1">
        <AuthorLine blog={blog} showMeta={false} />
        <h3 className="mt-2 font-serif text-lg font-bold leading-snug">
          <Link to={`/blog/${blog.slug}`} className="hover:underline">
            {blog.title}
          </Link>
        </h3>
        {blog.description && <p className="mt-1 line-clamp-2 text-sm text-zinc-600">{blog.description}</p>}
        <p className="mt-2 text-xs text-zinc-500">
          {[note, blog.readingTime && `${blog.readingTime} min read`].filter(Boolean).join(" · ")}
        </p>
      </div>
      <Button variant="ghost" size="sm" className="text-red-600" disabled={busy} onClick={() => onAction(blog)}>
        {actionLabel}
      </Button>
    </li>
  );
}