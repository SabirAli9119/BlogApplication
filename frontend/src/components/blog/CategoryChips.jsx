import { Link } from "react-router-dom";
import { cx } from "@/lib/utils";

function Chip({ to, active, children }) {
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={cx(
        "inline-flex items-center whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium",
        "transition-colors duration-150 motion-reduce:transition-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
        active
          ? "border-emerald-600 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 hover:border-emerald-700"
          : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50",
        "dark:focus-visible:ring-offset-stone-900",
        !active &&
          "dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-stone-600 dark:hover:bg-stone-800"
      )}
    >
      {children}
    </Link>
  );
}

// getHref(category) says where each chip goes; allHref adds an "All" chip
export default function CategoryChips({
  categories,
  activeSlug,
  getHref,
  allHref,
  label = "Topics",
}) {
  return (
    <nav aria-label={label} className="-mx-1 px-1">
      <ul
        className={cx(
          "flex gap-2",
          // Scroll horizontally on mobile, wrap on ≥sm
          "overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "sm:flex-wrap sm:overflow-visible sm:pb-0"
        )}
      >
        {allHref && (
          <li className="shrink-0">
            <Chip to={allHref} active={!activeSlug}>
              All
            </Chip>
          </li>
        )}

        {categories.map((category) => (
          <li key={category.id ?? category.slug} className="shrink-0">
            <Chip
              to={getHref(category)}
              active={Boolean(activeSlug) && category.slug === activeSlug}
            >
              {category.name}
            </Chip>
          </li>
        ))}
      </ul>
    </nav>
  );
}