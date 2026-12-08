import { formatCount } from "@/lib/format";
import { cx } from "@/lib/utils";

/*
 * Each tone is defined as a full set of tokens:
 * - border: subtle tinted border
 * - surface: soft tinted background
 * - label: secondary label color (readable on surface)
 * - value: primary value color (AA contrast on surface)
 */
const TONES = {
  emerald: {
    border: "border-emerald-200 dark:border-emerald-500/25",
    surface: "bg-emerald-50 dark:bg-emerald-500/10",
    label: "text-emerald-700/80 dark:text-emerald-300/80",
    value: "text-emerald-800 dark:text-emerald-200",
  },
  blue: {
    border: "border-blue-200 dark:border-blue-500/25",
    surface: "bg-blue-50 dark:bg-blue-500/10",
    label: "text-blue-700/80 dark:text-blue-300/80",
    value: "text-blue-800 dark:text-blue-200",
  },
  violet: {
    border: "border-violet-200 dark:border-violet-500/25",
    surface: "bg-violet-50 dark:bg-violet-500/10",
    label: "text-violet-700/80 dark:text-violet-300/80",
    value: "text-violet-800 dark:text-violet-200",
  },
  amber: {
    border: "border-amber-200 dark:border-amber-500/25",
    surface: "bg-amber-50 dark:bg-amber-500/10",
    label: "text-amber-700/80 dark:text-amber-300/80",
    value: "text-amber-800 dark:text-amber-200",
  },
  rose: {
    border: "border-rose-200 dark:border-rose-500/25",
    surface: "bg-rose-50 dark:bg-rose-500/10",
    label: "text-rose-700/80 dark:text-rose-300/80",
    value: "text-rose-800 dark:text-rose-200",
  },
  stone: {
    border: "border-stone-200 dark:border-stone-700",
    surface: "bg-stone-50 dark:bg-stone-800/50",
    label: "text-stone-600 dark:text-stone-400",
    value: "text-stone-900 dark:text-stone-50",
  },
};

export default function StatCard({ label, value, color = "emerald", icon: Icon }) {
  const tone = TONES[color] || TONES.emerald;

  return (
    <div
      className={cx(
        "rounded-2xl border p-5 shadow-sm",
        "transition-all duration-200 motion-reduce:transition-none",
        "hover:-translate-y-1 hover:shadow-md motion-reduce:hover:translate-y-0",
        tone.border,
        tone.surface
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className={cx("text-sm font-medium", tone.label)}>{label}</p>

        {Icon && (
          <span
            className={cx(
              "flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/70 dark:bg-white/5",
              tone.value
            )}
            aria-hidden="true"
          >
            <Icon className="size-4" />
          </span>
        )}
      </div>

      <p
        className={cx(
          "mt-2 font-serif text-2xl font-bold tracking-tight tabular-nums sm:text-3xl",
          tone.value
        )}
      >
        {formatCount(value)}
      </p>
    </div>
  );
}