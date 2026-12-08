import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "@/lib/utils";

/* ------------------------------ Page items -------------------------------- */

// Returns something like [1, "gap-3", 4, 5, 6, "gap-11", 12]
function pageItems(page, totalPages) {
  const wanted = [...new Set([1, totalPages, page - 1, page, page + 1])]
    .filter((number) => number >= 1 && number <= totalPages)
    .sort((a, b) => a - b);

  const items = [];
  wanted.forEach((number, index) => {
    if (index > 0 && number - wanted[index - 1] > 1) {
      items.push(`gap-${number}`);
    }
    items.push(number);
  });
  return items;
}

/* -------------------------------- Styles ---------------------------------- */

const BUTTON_CLASS = cx(
  "inline-flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm",
  "transition-colors duration-150 motion-reduce:transition-none",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
  "dark:focus-visible:ring-offset-stone-950",
  "disabled:pointer-events-none disabled:opacity-40"
);

const INACTIVE = cx(
  "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
  "dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
);

/* ------------------------------- Pagination ------------------------------- */

export default function Pagination({ page, totalPages, onChange, className }) {
  if (!totalPages || totalPages <= 1) return null;

  const items = pageItems(page, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className={cx(
        "flex flex-wrap items-center justify-center gap-1",
        className
      )}
    >
      {/* Previous */}
      <button
        type="button"
        className={cx(BUTTON_CLASS, INACTIVE)}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
      </button>

      {/* Page numbers + gaps */}
      {items.map((item) =>
        typeof item === "string" ? (
          <span
            key={item}
            aria-hidden="true"
            className="px-1 text-sm text-stone-400 dark:text-stone-500"
          >
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? "page" : undefined}
            aria-label={`Page ${item}`}
            className={cx(
              BUTTON_CLASS,
              item === page
                ? "bg-emerald-600 font-semibold text-white shadow-sm shadow-emerald-600/20 dark:bg-emerald-500"
                : INACTIVE
            )}
          >
            {item}
          </button>
        )
      )}

      {/* Next */}
      <button
        type="button"
        className={cx(BUTTON_CLASS, INACTIVE)}
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        aria-label="Next page"
      >
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
    </nav>
  );
}