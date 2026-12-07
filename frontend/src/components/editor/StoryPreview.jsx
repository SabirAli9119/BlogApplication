import ArticleContent from "@/components/blog/ArticleContent";

export default function StoryPreview({ fields, meta, categories }) {
  const topics = categories.filter((category) => fields.categoryIds.includes(category.id));

  return (
    <div className="rounded-2xl border bg-white px-5 py-8 sm:px-10">
      <p className="mb-8 rounded-lg bg-zinc-100 px-3 py-2 text-sm text-zinc-600">
        Preview: this is how readers will see your story.
      </p>

      {topics.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {topics.map((topic) => (
            <span key={topic.id} className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
              {topic.name}
            </span>
          ))}
        </div>
      )}

      <h1 className="mt-4 font-serif text-4xl font-bold leading-tight tracking-tight">
        {fields.title.trim() || "Untitled story"}
      </h1>
      {fields.description.trim() && <p className="mt-4 text-xl text-zinc-600">{fields.description}</p>}

      {meta.coverUrl && <img src={meta.coverUrl} alt="" className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover" />}

      <div className="mt-8">
        {fields.content ? <ArticleContent html={fields.content} /> : <p className="text-zinc-500">Nothing written yet.</p>}
      </div>

      {fields.tags.length > 0 && (
        <ul className="mt-8 flex flex-wrap gap-2" aria-label="Tags">
          {fields.tags.map((tag) => (
            <li key={tag} className="rounded-full bg-zinc-100 px-3 py-1 text-sm text-zinc-700">
              #{tag}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}