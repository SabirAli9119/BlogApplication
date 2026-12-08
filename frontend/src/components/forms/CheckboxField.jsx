import { useId } from "react";
import { cx } from "@/lib/utils";

// `label` can contain links, e.g. <>I agree to the <Link ...>Terms</Link></>
export default function CheckboxField({
  label,
  error,
  className,
  disabled,
  ...inputProps
}) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={className}>
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cx(
            "mt-0.5 size-4 shrink-0 rounded border-stone-300 accent-emerald-600",
            "transition-colors duration-150 motion-reduce:transition-none",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-60",
            "dark:border-stone-600 dark:bg-stone-800",
            "dark:focus-visible:ring-offset-stone-900",
            error && "border-rose-400 dark:border-rose-500"
          )}
          {...inputProps}
        />

        <label
          htmlFor={id}
          className={cx(
            "cursor-pointer text-sm leading-relaxed text-stone-700 dark:text-stone-300",
            disabled && "cursor-not-allowed opacity-60"
          )}
        >
          {label}
        </label>
      </div>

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