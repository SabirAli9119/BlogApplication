import { Check } from "lucide-react";

import { useCategories } from "@/queries/blogs";
import Skeleton from "@/components/ui/Skeleton";
import { cx } from "@/lib/utils";

export default function CategoryPicker({ selected, onChange }) {
  const categories = useCategories();
  const items = categories.data ?? [];

  const toggle = (id) =>
    onChange(
      selected.includes(id)
        ? selected.filter((entry) => entry !== id)
        : [...selected, id]
    );

  return (
    <fieldset className="space-y-2">
      <div>
        <legend className="text-sm font-medium text-stone-700 dark:text-stone-200">
          Topics
        </legend>
        <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
          Choose at least one so readers can find your story.
        </p>
      </div>

      {/* Loading */}
      {categories.isLoading && (
        <div className="flex flex-wrap gap-2" aria-hidden="true">
          {[64, 88, 72, 104, 80].map((width, i) => (
            <Skeleton
              key={i}
              className="h-8 rounded-full"
              style={{ width }}
            />
          ))}
        </div>
      )}

      {/* Error */}
      {categories.isError && (
        <p
          role="alert"
          className="text-sm text-rose-600 dark:text-rose-400"
        >
          {categories.error.message}
        </p>
      )}

      {/* Empty */}
      {categories.isSuccess && items.length === 0 && (
        <p className="rounded-lg border border-dashed border-stone-200 bg-stone-50/60 px-3 py-3 text-sm text-stone-500 dark:border-stone-700 dark:bg-stone-800/40 dark:text-stone-400">
          No topics available yet.
        </p>
      )}

      {/* List */}
      {items.length > 0 && (
        <div
          role="group"
          aria-label="Select topics"
          className="flex flex-wrap gap-2"
        >
          {items.map((category) => {
            const isSelected = selected.includes(category.id);

            return (
              <label
                key={category.id}
                className="cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={isSelected}
                  onChange={() => toggle(category.id)}
                />

                <span
                  className={cx(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm",
                    "transition-colors duration-150 motion-reduce:transition-none",
                    "peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500 peer-focus-visible:ring-offset-2",
                    "dark:peer-focus-visible:ring-offset-stone-900",
                    isSelected
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                      : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-stone-600 dark:hover:bg-stone-800"
                  )}
                >
                  {/* Check appears only when selected */}
                  {isSelected && (
                    <Check className="size-3.5" aria-hidden="true" strokeWidth={3} />
                  )}
                  {category.name}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}