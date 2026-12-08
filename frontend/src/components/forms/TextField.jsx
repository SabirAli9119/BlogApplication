import { useId } from "react";
import { cx } from "@/lib/utils";
import { inputClasses } from "@/lib/forms";

export default function TextField({
  label,
  error,
  hint,
  status,
  className,
  disabled,
  ...inputProps
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const statusId = `${id}-status`;

  const showHint = Boolean(hint) && !error;
  const showStatus = Boolean(status) && !error;

  const describedBy =
    [
      showHint && hintId,
      showStatus && statusId,
      error && errorId,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="text-sm font-medium text-stone-700 dark:text-stone-200"
      >
        {label}
      </label>

      <input
        id={id}
        disabled={disabled}
        className={cx(
          "mt-1",
          inputClasses(Boolean(error))
        )}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />

      {showStatus && (
        <div id={statusId} className="mt-1">
          {status}
        </div>
      )}

      {showHint && (
        <p
          id={hintId}
          className="mt-1 text-xs text-stone-500 dark:text-stone-400"
        >
          {hint}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}