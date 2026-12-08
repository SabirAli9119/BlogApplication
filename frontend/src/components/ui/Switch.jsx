import { useId } from "react";
import { cx } from "@/lib/utils";

export default function Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}) {
  const id = useId();
  const descriptionId = `${id}-description`;

  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className={cx(
            "text-sm font-medium text-stone-700 dark:text-stone-200",
            !disabled && "cursor-pointer"
          )}
        >
          {label}
        </label>

        {description && (
          <p
            id={descriptionId}
            className="mt-0.5 text-xs leading-relaxed text-stone-500 dark:text-stone-400"
          >
            {description}
          </p>
        )}
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? descriptionId : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full",
          "transition-colors duration-200 motion-reduce:transition-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
          "dark:focus-visible:ring-offset-stone-950",
          "disabled:cursor-not-allowed disabled:opacity-50",
          checked
            ? "bg-emerald-600 dark:bg-emerald-500"
            : "bg-stone-300 dark:bg-stone-700"
        )}
      >
        <span
          aria-hidden="true"
          className={cx(
            "inline-block size-5 rounded-full bg-white shadow",
            "transition-transform duration-200 motion-reduce:transition-none",
            checked ? "translate-x-[1.375rem]" : "translate-x-0.5"
          )}
        />
      </button>
    </div>
  );
}