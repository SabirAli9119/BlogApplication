import { Link, useSearchParams } from "react-router-dom";
import { X } from "lucide-react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useBlogList, useCategories } from "@/queries/blogs";
import { pluralize } from "@/lib/format";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import BlogCard, { BlogRowSkeleton } from "@/components/blog/BlogCard";
import CategoryChips from "@/components/blog/CategoryChips";
import SearchBox from "@/components/search/SearchBox";

const SORTS = [
  { value: "", label: "Best match" },
  { value: "latest", label: "Newest" },
  { value: "popular", label: "Most popular" },
];

function FilterTag({ label, onRemove }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-sm hover:bg-zinc-200"
    >
      {label}
      <X aria-hidden="true" className="size-3.5" />
      <span className="sr-only">Remove filter</span>
    </button>
  );
}

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const tag = searchParams.get("tag") || "";
  const sort = searchParams.get("sort") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  useDocumentTitle(q ? `Search: ${q}` : "Explore stories");

  const categories = useCategories();
  const results = useBlogList({ q, category, tag, sort, page, limit: 10 });

  const items = results.data?.items ?? [];
  const meta = results.data?.meta;
  const activeCategory = categories.data?.find((entry) => entry.slug === category);
  const hasFilters = Boolean(q || category || tag);

  // Change some parts of the URL; any change (except page) goes back to page 1
  const update = (changes) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!("page" in changes)) next.delete("page");
    setSearchParams(next);
  };

  const topicHref = (slug) => {
    const next = new URLSearchParams(searchParams);
    if (slug) next.set("category", slug);
    else next.delete("category");
    next.delete("page");
    const text = next.toString();
    return text ? `/search?${text}` : "/search";
  };

  const goToPage = (number) => {
    update({ page: number > 1 ? String(number) : "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 lg:px-6">
      <h1 className="font-serif text-4xl font-bold tracking-tight">
        {q ? `Results for “${q}”` : "Explore stories"}
      </h1>

      <div className="mt-6">
        <SearchBox key={q} initialQuery={q} onSubmit={(text) => update({ q: text })} />
      </div>

      {(categories.data?.length ?? 0) > 0 && (
        <div className="mt-6">
          <CategoryChips
            categories={categories.data}
            activeSlug={category}
            allHref={topicHref("")}
            getHref={(entry) => topicHref(entry.slug ?? "")}
          />
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {results.isSuccess && meta && (
            <span className="text-sm text-zinc-600">{pluralize(meta.total, "story").replace("storys", "stories")}</span>
          )}
          {q && <FilterTag label={`“${q}”`} onRemove={() => update({ q: "" })} />}
          {category && <FilterTag label={activeCategory?.name ?? category} onRemove={() => update({ category: "" })} />}
          {tag && <FilterTag label={`#${tag}`} onRemove={() => update({ tag: "" })} />}
        </div>

        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="sort" className="text-zinc-600">Sort by</label>
          <select
            id="sort"
            value={sort}
            onChange={(event) => update({ sort: event.target.value })}
            className="h-9 rounded-lg border border-zinc-300 bg-white px-2 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/30"
          >
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={cx("mt-2 transition-opacity", results.isPlaceholderData && "opacity-60")} aria-busy={results.isFetching}>
        {results.isLoading && [0, 1, 2, 3, 4].map((n) => <BlogRowSkeleton key={n} />)}

        {results.isError && (
          <Alert tone="error" className="mt-4">
            {results.error.message}{" "}
            <button type="button" onClick={() => results.refetch()} className="font-medium underline">Try again</button>
          </Alert>
        )}

        {results.isSuccess && items.length === 0 && (
          <EmptyState
            className="mt-6"
            title="No stories found"
            message={hasFilters ? "Try different words, or remove a filter." : "Nothing has been published yet."}
            action={
              hasFilters ? (
                <Button as={Link} to="/search" variant="secondary">Clear all filters</Button>
              ) : (
                <Button as={Link} to="/write">Write a story</Button>
              )
            }
          />
        )}

        {items.map((blog) => (
          <BlogCard key={blog.id} blog={blog} variant="row" />
        ))}
      </div>

      {meta && <Pagination className="mt-8" page={meta.page} totalPages={meta.totalPages} onChange={goToPage} />}
    </div>
  );
}