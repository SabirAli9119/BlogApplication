import { cx } from "@/lib/utils";

export default function Spinner({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-block size-5 animate-spin rounded-full border-2 border-current border-t-transparent",
        "motion-reduce:animate-none motion-reduce:border-t-current motion-reduce:opacity-60",
        className
      )}
    />
  );
}