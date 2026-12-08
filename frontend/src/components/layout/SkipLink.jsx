import { cx } from "@/lib/utils";

// Lets keyboard users jump straight past the header
export default function SkipLink() {
  return (
    <a
      href="#main"
      className={cx(
        "sr-only",
        "focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100]",
        "focus:rounded-lg focus:px-4 focus:py-2.5",
        "focus:bg-emerald-600 focus:text-sm focus:font-semibold focus:text-white",
        "focus:shadow-lg focus:shadow-emerald-600/30",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
        "dark:focus-visible:ring-offset-stone-950",
        "motion-reduce:transition-none"
      )}
    >
      Skip to content
    </a>
  );
}