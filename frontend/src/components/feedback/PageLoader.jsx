import Spinner from "@/components/ui/Spinner";
import { cx } from "@/lib/utils";

export default function PageLoader({ label = "Loading…", compact = false }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cx(
        "flex flex-col items-center justify-center gap-3",
        compact ? "py-10" : "min-h-[40vh] px-4",
      )}
    >
      <span
        className={cx(
          "flex items-center justify-center rounded-full",
          "bg-emerald-50 text-emerald-600",
          "dark:bg-emerald-500/10 dark:text-emerald-400",
          compact ? "size-10" : "size-14",
        )}
      >
        <Spinner className={compact ? "size-5" : "size-7"} />
      </span>

      <span
        className={cx(
          "text-sm font-medium text-stone-600 dark:text-stone-400",
          // Visible on ≥sm when not compact; always sr-only when compact
          compact ? "sr-only" : "sr-only sm:not-sr-only",
        )}
      >
        {label}
      </span>
    </div>
  );
}