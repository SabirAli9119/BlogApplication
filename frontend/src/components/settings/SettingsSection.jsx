import { useId } from "react";
import { cx } from "@/lib/utils";

export default function SettingsSection({ title, description, children }) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className={cx(
        "rounded-2xl border p-5 sm:p-6",
        "border-stone-200 bg-white",
        "dark:border-stone-800 dark:bg-stone-900"
      )}
    >
      <h2
        id={headingId}
        className="font-serif text-lg font-bold text-stone-900 sm:text-xl dark:text-stone-50"
      >
        {title}
      </h2>

      {description && (
        <p className="mt-1 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          {description}
        </p>
      )}

      <div className="mt-4">{children}</div>
    </section>
  );
}