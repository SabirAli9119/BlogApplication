import { cx } from "@/lib/utils";

// A pulsing block shown while content loads
export default function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        "animate-pulse rounded-md",
        "bg-stone-200/80 dark:bg-stone-800",
        "motion-reduce:animate-none motion-reduce:bg-stone-200 dark:motion-reduce:bg-stone-800",
        className
      )}
    />
  );
}