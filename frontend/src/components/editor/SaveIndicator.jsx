import { cx } from "@/lib/utils";

const STATES = {
  saved: { dot: "bg-brand-500", label: "Saved" },
  dirty: { dot: "bg-amber-500", label: "Unsaved changes" },
  saving: { dot: "bg-zinc-400", label: "Saving…" },
  error: { dot: "bg-red-500", label: "Couldn't save" },
  conflict: { dot: "bg-red-500", label: "Edit conflict" },
};

export default function SaveIndicator({ state, error, onRetry }) {
  const { dot, label } = STATES[state] ?? STATES.saved;
  return (
    <p role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-zinc-600">
      <span aria-hidden="true" className={cx("size-2 rounded-full", dot)} />
      {label}
      {state === "error" && (
        <>
          {error && (
            <span className="hidden max-w-48 truncate text-xs text-red-600 sm:inline" title={error}>
              {error}
            </span>
          )}
          <button type="button" onClick={onRetry} className="font-medium text-brand-700 underline">
            Retry
          </button>
        </>
      )}
    </p>
  );
}