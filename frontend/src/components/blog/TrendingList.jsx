import { Link } from "react-router-dom";
import AuthorLine from "./AuthorLine";

export default function TrendingList({ blogs }) {
  return (
    <ol className="space-y-5">
      {blogs.map((blog, index) => (
        <li key={blog.id} className="relative flex gap-4">
          <span aria-hidden="true" className="font-serif text-3xl font-bold leading-none text-zinc-300">
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0">
            <AuthorLine blog={blog} showMeta={false} />
            <h3 className="mt-1.5 font-serif text-base font-bold leading-snug">
              <Link to={`/blog/${blog.slug}`} className="after:absolute after:inset-0 hover:underline">
                {blog.title}
              </Link>
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              {[blog.readingTime && `${blog.readingTime} min read`].filter(Boolean).join(" · ")}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}