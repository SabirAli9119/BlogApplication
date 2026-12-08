import { Braces } from "lucide-react";

// Only shown while developing: the raw answer, so a surprising shape is easy to spot
export default function DevJson({
  data,
  label = "Raw API answer (development only)",
}) {
  if (!import.meta.env.DEV || data === undefined) return null;

  return (
    <details
      className="
        group mt-8 rounded-lg border border-dashed border-amber-300 bg-amber-50/60 p-3 text-xs
        dark:border-amber-500/30 dark:bg-amber-500/5
      "
    >
      <summary
        className="
          flex cursor-pointer items-center gap-2 rounded-md font-medium text-amber-800
          transition-colors hover:text-amber-900
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2
          dark:text-amber-300 dark:hover:text-amber-200 dark:focus-visible:ring-offset-stone-900
        "
      >
        <Braces className="size-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </summary>

      <pre
        className="
          mt-2 max-h-80 overflow-auto rounded-md border border-amber-200/70 bg-white p-3
          font-mono text-[11px] leading-relaxed text-stone-800
          whitespace-pre-wrap break-words
          dark:border-amber-500/20 dark:bg-stone-900 dark:text-stone-200
        "
      >
        {JSON.stringify(data, null, 2)}
      </pre>
    </details>
  );
}