import { useId } from "react";
import { cx } from "@/lib/utils";
import { controlClasses } from "@/lib/forms";

export default function TextareaField({
  label,
  error,
  hint,
  className,
  rows = 4,
  disabled,
  ...textareaProps
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  const showHint = Boolean(hint) && !error;
  const describedBy =
    [showHint && hintId, error && errorId].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="text-sm font-medium text-stone-700 dark:text-stone-200"
      >
        {label}
      </label>

      <textarea
        id={id}
        rows={rows}
        disabled={disabled}
        className={cx(
          "mt-1 py-2",
          "block w-full resize-y min-h-[2.5rem]",
          "leading-relaxed",
          controlClasses(Boolean(error))
        )}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...textareaProps}
      />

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