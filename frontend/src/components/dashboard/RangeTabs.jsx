import { RANGES } from "@/config/dashboard";
import { cx } from "@/lib/utils";

export default function RangeTabs({ value, onChange }) {
  return (
    <div
      role="group"
      aria-label="Time range"
      className={cx(
        "inline-flex w-fit items-center gap-0.5 rounded-full p-1",
        "bg-stone-100 dark:bg-stone-800/70"
      )}
    >
      {RANGES.map((range) => {
        const isActive = range.value === value;

        return (
          <button
            key={range.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(range.value)}
            className={cx(
              "rounded-full px-3 py-1 text-sm whitespace-nowrap",
              "transition-colors duration-150 motion-reduce:transition-none",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
              "dark:focus-visible:ring-offset-stone-900",
              isActive
                ? "bg-white font-semibold text-stone-900 shadow-sm dark:bg-stone-900 dark:text-stone-50"
                : "font-medium text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
            )}
          >
            {range.label}
          </button>
        );
      })}
    </div>
  );
}