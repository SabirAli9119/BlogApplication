import { forwardRef } from "react";
import { cx } from "@/lib/utils";

/* --------------------------------- Base --------------------------------- */

const BASE = cx(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold",
  "transition-[background-color,border-color,color,box-shadow,transform] duration-200",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
  "dark:focus-visible:ring-offset-stone-950",
  "disabled:pointer-events-none disabled:opacity-55",
  "aria-disabled:pointer-events-none aria-disabled:opacity-55",
  "motion-reduce:transition-none"
);

/* ------------------------------- Variants -------------------------------- */

const VARIANTS = {
  primary: cx(
    "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20",
    "hover:bg-emerald-700 hover:shadow-md hover:shadow-emerald-600/25",
    "active:translate-y-0",
    "dark:bg-emerald-500 dark:hover:bg-emerald-600 dark:shadow-emerald-500/20"
  ),

  secondary: cx(
    "border border-stone-300 bg-white text-stone-700",
    "hover:border-stone-400 hover:bg-stone-50 hover:text-stone-950",
    "dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300",
    "dark:hover:border-stone-600 dark:hover:bg-stone-800 dark:hover:text-stone-100"
  ),

  ghost: cx(
    "bg-transparent text-stone-700 hover:bg-stone-100 hover:text-stone-950",
    "dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-stone-100"
  ),

  danger: cx(
    "bg-rose-600 text-white shadow-sm shadow-rose-600/20",
    "hover:bg-rose-700 hover:shadow-md hover:shadow-rose-600/25",
    "dark:bg-rose-500 dark:hover:bg-rose-600 dark:shadow-rose-500/20"
  ),

  link: cx(
    "bg-transparent text-emerald-700 underline-offset-4 hover:underline",
    "dark:text-emerald-400"
  ),
};

/* --------------------------------- Sizes ---------------------------------- */

const SIZES = {
  sm: "h-9 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-sm sm:text-base",
  icon: "size-9 p-0",
};

/* -------------------------------- Component ------------------------------- */

const Button = forwardRef(function Button(
  {
    as: Tag = "button",
    variant = "primary",
    size = "md",
    type,
    className,
    children,
    loading = false,
    disabled = false,
    ...rest
  },
  ref
) {
  const isDisabled = disabled || loading;
  const isNativeButton = Tag === "button";

  // For non-native tags (Link, a, etc.), prevent click + keyboard activation
  // when disabled or loading.
  const interactionProps = isNativeButton
    ? { type: type || "button", disabled: isDisabled }
    : isDisabled
      ? {
          "aria-disabled": true,
          tabIndex: -1,
          onClick: (event) => {
            event.preventDefault();
            event.stopPropagation();
          },
          onKeyDown: (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              event.stopPropagation();
            }
          },
        }
      : {};

  return (
    <Tag
      ref={ref}
      aria-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      className={cx(
        BASE,
        VARIANTS[variant] ?? VARIANTS.primary,
        SIZES[size] ?? SIZES.md,
        // Custom className goes LAST so it wins against variant defaults
        className
      )}
      {...interactionProps}
      {...rest}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </Tag>
  );
});

export default Button;