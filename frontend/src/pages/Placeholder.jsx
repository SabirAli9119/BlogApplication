import { Sparkles, Construction } from "lucide-react";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { cx } from "@/lib/utils";

// Stands in for screens we build in later phases
export default function Placeholder({ title, phase, children }) {
  useDocumentTitle(title);

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      {/* Phase badge */}
      <p
        className={cx(
          "mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1",
          "bg-emerald-50 text-xs font-semibold text-emerald-700",
          "dark:bg-emerald-500/10 dark:text-emerald-300"
        )}
      >
        <Sparkles className="size-3" aria-hidden="true" />
        Coming in {phase}
      </p>

      {/* Title */}
      <h1
        className={cx(
          "flex items-center gap-2 font-serif text-2xl font-bold tracking-tight",
          "text-stone-900 sm:text-3xl dark:text-stone-50"
        )}
      >
        <Construction
          className="size-6 shrink-0 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
        {title}
      </h1>

      {/* Body */}
      {children && (
        <p className="mt-3 text-sm leading-relaxed text-stone-600 sm:text-base dark:text-stone-400">
          {children}
        </p>
      )}
    </section>
  );
}