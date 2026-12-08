import { AlertTriangle, RefreshCw } from "lucide-react";

import Button from "@/components/ui/Button";
import { cx } from "@/lib/utils";

export default function ErrorState({
  title = "Something went wrong",
  message = "We couldn't reach the server. Please check your connection and try again.",
  onRetry,
  onReset,
  retryLabel = "Try again",
  resetLabel = "Reload page",
}) {
  return (
    <div
      role="alert"
      className="mx-auto flex min-h-[40vh] max-w-md flex-col items-center justify-center px-4 text-center"
    >
      {/* Icon */}
      <span
        className={cx(
          "mb-4 flex size-12 items-center justify-center rounded-full",
          "bg-rose-50 text-rose-600",
          "dark:bg-rose-500/10 dark:text-rose-400"
        )}
      >
        <AlertTriangle className="size-6" aria-hidden="true" />
      </span>

      {/* Title */}
      <h2 className="font-serif text-xl font-bold text-stone-900 sm:text-2xl dark:text-stone-50">
        {title}
      </h2>

      {/* Message */}
      <p className="mt-2 text-sm leading-relaxed text-stone-600 sm:text-base dark:text-stone-400">
        {message}
      </p>

      {/* Actions */}
      {(onReset || onRetry) && (
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          {onReset && (
            <Button onClick={onReset}>
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw className="size-4" aria-hidden="true" />
                {resetLabel}
              </span>
            </Button>
          )}

          {onRetry && (
            <Button
              variant={onReset ? "secondary" : "primary"}
              onClick={onRetry}
            >
              {onReset ? retryLabel : retryLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}