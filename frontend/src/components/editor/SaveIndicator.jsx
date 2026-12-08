import { AlertCircle, Check, Loader2 } from "lucide-react";
import { cx } from "@/lib/utils";

/* --------------------------------- States --------------------------------- */

const STATES = {
  saved: {
    dot: "bg-emerald-500",
    label: "Saved",
    icon: Check,
    tone: "text-stone-600 dark:text-stone-400",
  },
  dirty: {
    dot: "bg-amber-500",
    label: "Unsaved changes",
    tone: "text-stone-700 dark:text-stone-300",
  },
  saving: {
    dot: "bg-stone-400",
    label: "Saving…",
    icon: Loader2,
    tone: "text-stone-600 dark:text-stone-400",
  },
  error: {
    dot: "bg-rose-500",
    label: "Couldn't save",
    icon: AlertCircle,
    tone: "text-rose-700 dark:text-rose-400",
  },
  conflict: {
    dot: "bg-rose-500",
    label: "Edit conflict",
    icon: AlertCircle,
    tone: "text-rose-700 dark:text-rose-400",
  },
};

/* ------------------------------ Save indicator ---------------------------- */

export default function SaveIndicator({ state, error, onRetry }) {
  const config = STATES[state] ?? STATES.saved;
  const { dot, label, icon: Icon, tone } = config;

  const showRetry = state === "error" || state === "conflict";

  return (
    <p
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm"
    >
      {/* State marker: spinner for saving, dot otherwise */}
      {state === "saving" ? (
        <Loader2
          aria-hidden="true"
          className="size-3.5 shrink-0 animate-spin text-stone-500 motion-reduce:animate-none dark:text-stone-400"
        />
      ) : (
        <span
          aria-hidden="true"
          className={cx("size-2 shrink-0 rounded-full", dot)}
        />
      )}

      {/* Label */}
      <span className={cx("font-medium", tone)}>{label}</span>

      {/* Error details + retry */}
      {showRetry && (
        <>
          {error && (
            <span
              className="hidden max-w-48 truncate text-xs text-rose-600 sm:inline dark:text-rose-400"
              title={error}
            >
              {error}
            </span>
          )}

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={cx(
                "rounded-md px-2 py-0.5 text-xs font-semibold",
                "text-emerald-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "dark:text-emerald-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300",
                "dark:focus-visible:ring-offset-stone-900",
                "motion-reduce:transition-none"
              )}
            >
              Retry
            </button>
          )}
        </>
      )}
    </p>
  );
}