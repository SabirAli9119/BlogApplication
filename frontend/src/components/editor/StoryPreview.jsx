import { Eye } from "lucide-react";

import ArticleContent from "@/components/blog/ArticleContent";
import { cx } from "@/lib/utils";

export default function StoryPreview({ fields, meta, categories }) {
  const topics = categories.filter((category) =>
    fields.categoryIds.includes(category.id)
  );

  const title = fields.title.trim() || "Untitled story";
  const description = fields.description.trim();

  return (
    <div
      className={cx(
        "rounded-2xl border px-5 py-8 sm:px-10",
        "border-stone-200 bg-white",
        "dark:border-stone-800 dark:bg-stone-900"
      )}
    >
      {/* Preview banner */}
      <p
        className={cx(
          "mb-8 flex items-center gap-2 rounded-lg px-3 py-2 text-sm",
          "bg-amber-50 text-amber-800",
          "dark:bg-amber-500/10 dark:text-amber-300"
        )}
      >
        <Eye className="size-4 shrink-0" aria-hidden="true" />
        <span>
          <span className="font-semibold">Preview:</span> this is how readers
          will see your story.
        </span>
      </p>

      {/* Topics */}
      {topics.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Topics">
          {topics.map((topic) => (
            <li
              key={topic.id}
              className={cx(
                "rounded-full px-3 py-1 text-xs font-semibold",
                "bg-emerald-50 text-emerald-700",
                "dark:bg-emerald-500/10 dark:text-emerald-300"
              )}
            >
              {topic.name}
            </li>
          ))}
        </ul>
      )}

      {/* Title */}
      <h1
        className={cx(
          "mt-4 font-serif text-3xl font-bold leading-tight tracking-tight",
          "text-stone-900 sm:text-4xl dark:text-stone-50"
        )}
      >
        {title}
      </h1>

      {/* Description */}
      {description && (
        <p className="mt-4 text-lg leading-relaxed text-stone-600 sm:text-xl dark:text-stone-400">
          {description}
        </p>
      )}

      {/* Cover */}
      {meta.coverUrl && (
        <img
          src={meta.coverUrl}
          alt=""
          className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover"
        />
      )}

      {/* Content */}
      <div className="mt-8">
        {fields.content ? (
          <ArticleContent html={fields.content} />
        ) : (
          <p
            className={cx(
              "rounded-lg border border-dashed px-4 py-6 text-center text-sm",
              "border-stone-200 bg-stone-50/60 text-stone-500",
              "dark:border-stone-700 dark:bg-stone-800/40 dark:text-stone-400"
            )}
          >
            Nothing written yet.
          </p>
        )}
      </div>

      {/* Tags */}
      {fields.tags.length > 0 && (
        <ul className="mt-8 flex flex-wrap gap-2" aria-label="Tags">
          {fields.tags.map((tag) => (
            <li
              key={tag}
              className={cx(
                "rounded-full px-3 py-1 text-sm",
                "bg-stone-100 text-stone-700",
                "dark:bg-stone-800 dark:text-stone-300"
              )}
            >
              #{tag}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}