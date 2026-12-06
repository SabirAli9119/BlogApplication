import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "@/lib/utils";

// [1, "gap-4", 5, 6, 7, "gap-10", 12]
function pageItems(page, totalPages) {
  const wanted = [...new Set([1, totalPages, page - 1, page, page + 1])]
    .filter((number) => number >= 1 && number <= totalPages)
    .sort((a, b) => a - b);
  const items = [];
  wanted.forEach((number, index) => {
    if (index > 0 && number - wanted[index - 1] > 1) items.push(`gap-${number}`);
    items.push(number);
  });
  return items;
}

const buttonClass =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40";

export default function Pagination({ page, totalPages, onChange, className }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className={cx("flex flex-wrap items-center justify-center gap-1", className)}>
      <button type="button" className={cx(buttonClass, "hover:bg-zinc-100")} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <ChevronLeft aria-hidden="true" className="size-4" />
      </button>
      {pageItems(page, totalPages).map((item) =>
        typeof item === "string" ? (
          <span key={item} aria-hidden="true" className="px-1 text-zinc-400">…</span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? "page" : undefined}
            aria-label={`Page ${item}`}
            className={cx(buttonClass, item === page ? "bg-brand-600 font-medium text-white" : "hover:bg-zinc-100")}
          >
            {item}
          </button>
        )
      )}
      <button type="button" className={cx(buttonClass, "hover:bg-zinc-100")} disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Next page">
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
    </nav>
  );
}