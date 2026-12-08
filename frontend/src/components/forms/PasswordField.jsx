import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cx } from "@/lib/utils";
import { inputClasses } from "@/lib/forms";

export default function PasswordField({
  label,
  error,
  hint,
  labelAction,
  className,
  ...inputProps
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  const showHint = Boolean(hint) && !error;
  const describedBy =
    [showHint && hintId, error && errorId].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className={className}>
      {/* Label row */}
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-sm font-medium text-stone-700 dark:text-stone-200"
        >
          {label}
        </label>
        {labelAction}
      </div>

      {/* Input + toggle */}
      <div className="relative mt-1">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className={cx(inputClasses(Boolean(error)), "pr-11")}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...inputProps}
        />

        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          aria-controls={id}
          className={cx(
            "absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2",
            "text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
            "dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100",
            "dark:focus-visible:ring-offset-stone-900",
            "motion-reduce:transition-none"
          )}
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-4" />
          ) : (
            <Eye aria-hidden="true" className="size-4" />
          )}
        </button>
      </div>

      {/* Hint */}
      {showHint && (
        <p
          id={hintId}
          className="mt-1 text-xs text-stone-500 dark:text-stone-400"
        >
          {hint}
        </p>
      )}

      {/* Error */}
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