import { useCategories } from "@/queries/blogs";
import Skeleton from "@/components/ui/Skeleton";

export default function CategoryPicker({ selected, onChange }) {
  const categories = useCategories();

  const toggle = (id) => onChange(selected.includes(id) ? selected.filter((entry) => entry !== id) : [...selected, id]);

  return (
    <fieldset>
      <legend className="text-sm font-medium">Topics</legend>
      <p className="mt-0.5 text-xs text-zinc-500">Choose at least one so readers can find your story.</p>

      {categories.isLoading && <Skeleton className="mt-2 h-16 w-full" />}
      {categories.isError && <p className="mt-2 text-sm text-red-600">{categories.error.message}</p>}

      <div className="mt-2 flex flex-wrap gap-2">
        {(categories.data ?? []).map((category) => (
          <label key={category.id} className="cursor-pointer">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={selected.includes(category.id)}
              onChange={() => toggle(category.id)}
            />
            <span className="inline-block rounded-full border bg-white px-3 py-1.5 text-sm text-zinc-700 transition-colors hover:bg-zinc-100 peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600">
              {category.name}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}