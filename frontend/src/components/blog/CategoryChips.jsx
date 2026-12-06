import { Link } from "react-router-dom";
import { cx } from "@/lib/utils";

function Chip({ to, active, children }) {
  return (
    <Link
      to={to}
      aria-current={active ? "true" : undefined}
      className={cx(
        "inline-block rounded-full border px-3 py-1.5 text-sm transition-colors",
        active ? "border-brand-600 bg-brand-600 text-white" : "bg-white text-zinc-700 hover:bg-zinc-100"
      )}
    >
      {children}
    </Link>
  );
}

// getHref(category) says where each chip goes; allHref adds an "All" chip
export default function CategoryChips({ categories, activeSlug, getHref, allHref, label = "Topics" }) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2">
        {allHref && (
          <li>
            <Chip to={allHref} active={!activeSlug}>All</Chip>
          </li>
        )}
        {categories.map((category) => (
          <li key={category.id ?? category.slug}>
            <Chip to={getHref(category)} active={Boolean(activeSlug) && category.slug === activeSlug}>
              {category.name}
            </Chip>
          </li>
        ))}
      </ul>
    </nav>
  );
}