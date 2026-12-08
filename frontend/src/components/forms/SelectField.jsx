import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { cx } from "@/lib/utils";
import { inputClasses } from "@/lib/forms";

export default function SelectField({
  label,
  error,
  hint,
  options,
  placeholder = "Select…",
  className,
  disabled,
  ...selectProps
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

      <div className="relative mt-1">
        <select
          id={id}
          disabled={disabled}
          className={cx(
            inputClasses(Boolean(error)),
            "w-full appearance-none pr-10",
            disabled && "cursor-not-allowed opacity-60"
          )}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...selectProps}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {/* Custom chevron — purely decorative */}
        <span
          aria-hidden="true"
          className={cx(
            "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2",
            "text-stone-500 dark:text-stone-400",
            disabled && "opacity-60"
          )}
        >
          <ChevronDown className="size-4" />
        </span>
      </div>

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