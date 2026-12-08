import { Link, useSearchParams } from "react-router-dom";
import {
  RotateCw,
  SearchX,
  SlidersHorizontal,
  X,
  ChevronDown,
} from "lucide-react";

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

/* ---------------------------------- Sort ---------------------------------- */

const SORTS = [
  { value: "", label: "Best match" },
  { value: "latest", label: "Newest" },
  { value: "popular", label: "Most popular" },
];

/* ------------------------------- Filter chip ------------------------------ */

function FilterChip({ label, onRemove }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className={cx(
        "group inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm",
        "border border-emerald-200 bg-emerald-50 text-emerald-800",
        "transition-colors hover:border-emerald-300 hover:bg-emerald-100",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
        "dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-200",
        "dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/15",
        "dark:focus-visible:ring-offset-stone-950",
        "motion-reduce:transition-none"
      )}
    >
      {label}
      <X
        aria-hidden="true"
        className="size-3.5 text-emerald-600/70 transition-colors group-hover:text-emerald-800 dark:text-emerald-300/70 dark:group-hover:text-emerald-100"
      />
      <span className="sr-only">Remove filter</span>
    </button>
  );
}

/* ------------------------------- Result count ----------------------------- */

function ResultCount({ total }) {
  // pluralize() returns "1 story" / "2 storys"; normalize the irregular plural.
  const label = pluralize(total, "story").replace(/\bstorys\b/, "stories");

  return (
    <span
      className="text-sm font-medium text-stone-600 dark:text-stone-400"
      aria-live="polite"
    >
      {label}
    </span>
  );
}

/* ---------------------------------- Page ---------------------------------- */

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
  const activeCategory = categories.data?.find(
    (entry) => entry.slug === category
  );
  const hasFilters = Boolean(q || category || tag);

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

  const clearAll = () => setSearchParams({});

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 lg:px-6">
      {/* Heading */}
      <header className="animate-fade-in motion-reduce:animate-none">
        <h1 className="break-words font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-4xl dark:text-stone-50">
          {q ? (
            <>
              Results for{" "}
              <span className="text-emerald-700 dark:text-emerald-400">
                &ldquo;{q}&rdquo;
              </span>
            </>
          ) : (
            "Explore stories"
          )}
        </h1>
      </header>

      {/* Search box */}
      <div className="mt-6">
        <SearchBox
          key={q}
          initialQuery={q}
          onSubmit={(text) => update({ q: text })}
        />
      </div>

      {/* Category chips */}
      {(categories.data?.length ?? 0) > 0 && (
        <div className="mt-6 min-w-0">
          <CategoryChips
            categories={categories.data}
            activeSlug={category}
            allHref={topicHref("")}
            getHref={(entry) => topicHref(entry.slug ?? "")}
          />
        </div>
      )}

      {/* Toolbar */}
      <div
        className={cx(
          "mt-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4",
          "border-stone-200",
          "dark:border-stone-800"
        )}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {results.isSuccess && meta && <ResultCount total={meta.total} />}

          {q && (
            <FilterChip
              label={`"${q}"`}
              onRemove={() => update({ q: "" })}
            />
          )}
          {category && (
            <FilterChip
              label={activeCategory?.name ?? category}
              onRemove={() => update({ category: "" })}
            />
          )}
          {tag && (
            <FilterChip
              label={`#${tag}`}
              onRemove={() => update({ tag: "" })}
            />
          )}

          {hasFilters && (
            <button
              type="button"
              onClick={clearAll}
              className={cx(
                "rounded-md px-2 py-1 text-xs font-semibold text-emerald-700",
                "underline-offset-4 transition-colors hover:text-emerald-900 hover:underline",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "dark:text-emerald-400 dark:hover:text-emerald-300",
                "dark:focus-visible:ring-offset-stone-950",
                "motion-reduce:transition-none"
              )}
            >
              Clear all
            </button>
          )}
        </div>

        {/* Sort */}
        <div className="flex shrink-0 items-center gap-2 text-sm">
          <label
            htmlFor="sort"
            className="flex items-center gap-1.5 font-medium text-stone-600 dark:text-stone-400"
          >
            <SlidersHorizontal
              className="size-3.5 text-stone-400 dark:text-stone-500"
              aria-hidden="true"
            />
            Sort by
          </label>

          <div className="relative">
            <select
              id="sort"
              value={sort}
              onChange={(event) => update({ sort: event.target.value })}
              className={cx(
                "h-9 appearance-none rounded-lg border pl-2.5 pr-8 text-sm",
                "border-stone-300 bg-white text-stone-900",
                "outline-none transition-colors duration-150",
                "hover:border-stone-400",
                "focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25",
                "dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100",
                "dark:hover:border-stone-600 dark:focus:border-emerald-400",
                "motion-reduce:transition-none"
              )}
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-stone-500 dark:text-stone-400"
            />
          </div>
        </div>
      </div>

      {/* Results */}
      <div
        className={cx(
          "mt-4 space-y-4 transition-opacity duration-200 motion-reduce:transition-none",
          results.isPlaceholderData && "opacity-60"
        )}
        aria-busy={results.isFetching}
        aria-live="polite"
      >
        {/* Loading */}
        {results.isLoading &&
          [0, 1, 2, 3, 4].map((n) => <BlogRowSkeleton key={n} />)}

        {/* Error */}
        {results.isError && (
          <Alert tone="error">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                {results.error?.message || "We couldn't load stories."}
              </span>
              <button
                type="button"
                onClick={() => results.refetch()}
                className={cx(
                  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold text-emerald-700",
                  "underline decoration-emerald-700/30 underline-offset-2",
                  "transition-colors hover:bg-emerald-50 hover:no-underline",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                  "dark:text-emerald-400 dark:decoration-emerald-400/30",
                  "dark:hover:bg-emerald-500/10",
                  "dark:focus-visible:ring-offset-stone-900",
                  "motion-reduce:transition-none"
                )}
              >
                <RotateCw className="size-3.5" aria-hidden="true" />
                Try again
              </button>
            </div>
          </Alert>
        )}

        {/* Empty */}
        {results.isSuccess && items.length === 0 && (
          <EmptyState
            className="mt-6"
            icon={SearchX}
            title="No stories found"
            message={
              hasFilters
                ? "Try different words, or remove a filter."
                : "Nothing has been published yet."
            }
            action={
              hasFilters ? (
                <Button as={Link} to="/search" variant="secondary">
                  Clear all filters
                </Button>
              ) : (
                <Button as={Link} to="/write">
                  Write a story
                </Button>
              )
            }
          />
        )}

        {/* Results list */}
        {items.map((blog, index) => (
          <div
            key={blog.id}
            className="min-w-0 animate-fade-in motion-reduce:animate-none"
            style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
          >
            <BlogCard blog={blog} variant="row" />
          </div>
        ))}
      </div>

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <Pagination
          className="mt-8"
          page={meta.page}
          totalPages={meta.totalPages}
          onChange={goToPage}
        />
      )}
    </div>
  );
}