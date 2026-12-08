import { Check } from "lucide-react";
import { cx } from "@/lib/utils";

/* --------------------------------- Step ---------------------------------- */

function Step({ label, index, current }) {
  const state =
    index < current ? "done" : index === current ? "current" : "todo";

  return (
    <li
      className="flex min-w-0 flex-1 flex-col gap-2"
      aria-current={state === "current" ? "step" : undefined}
    >
      {/* Bar segment */}
      <div
        aria-hidden="true"
        className={cx(
          "relative h-1.5 overflow-hidden rounded-full",
          "transition-colors duration-300 motion-reduce:transition-none",
          state === "todo"
            ? "bg-stone-200 dark:bg-stone-800"
            : "bg-emerald-600 dark:bg-emerald-500"
        )}
      >
        {/* Subtle shimmer only on the current step */}
        {state === "current" && (
          <span className="absolute inset-0 animate-pulse bg-white/25 motion-reduce:animate-none" />
        )}
      </div>

      {/* Label row */}
      <span className="flex min-w-0 items-center gap-1.5">
        {/* State dot / check */}
        <span
          aria-hidden="true"
          className={cx(
            "flex size-4 shrink-0 items-center justify-center rounded-full",
            "transition-colors duration-300 motion-reduce:transition-none",
            state === "done" && "bg-emerald-600 text-white dark:bg-emerald-500",
            state === "current" &&
              "bg-emerald-600 text-white ring-2 ring-emerald-600/25 dark:bg-emerald-500 dark:ring-emerald-500/30",
            state === "todo" &&
              "bg-stone-200 text-stone-400 dark:bg-stone-800 dark:text-stone-600"
          )}
        >
          {state === "done" ? (
            <Check className="size-2.5" strokeWidth={3} aria-hidden="true" />
          ) : state === "current" ? (
            <span className="size-1.5 rounded-full bg-white" />
          ) : (
            <span className="size-1 rounded-full bg-stone-400 dark:bg-stone-600" />
          )}
        </span>

        {/* Label — full on ≥sm, current-only on mobile */}
        <span
          className={cx(
            "min-w-0 truncate text-xs",
            "transition-colors duration-150 motion-reduce:transition-none",
            // Show all labels on sm+, only the current one on mobile
            state === "current" ? "block" : "hidden sm:block",
            state === "current" &&
              "font-semibold text-stone-900 dark:text-stone-50",
            state === "done" && "font-medium text-stone-600 dark:text-stone-400",
            state === "todo" && "text-stone-400 dark:text-stone-600"
          )}
        >
          {label}
        </span>
      </span>
    </li>
  );
}

/* ------------------------------ Main indicator ---------------------------- */

export default function StepIndicator({ steps, current }) {
  return (
    <nav aria-label="Sign-up progress" className="w-full">
      <ol className="flex items-start gap-2 sm:gap-3">
        {steps.map((label, index) => (
          <Step
            key={label}
            label={label}
            index={index}
            current={current}
          />
        ))}
      </ol>

      {/* Screen reader announcement of current step */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        Step {current + 1} of {steps.length}: {steps[current]}
      </p>
    </nav>
  );
}