import { Inbox } from "lucide-react";
import { cx } from "@/lib/utils";

export default function EmptyState({
  title,
  message,
  action,
  icon: Icon = Inbox,
  className,
}) {
  return (
    <div
      className={cx(
        "flex flex-col items-center rounded-2xl border border-dashed px-6 py-12 text-center",
        "border-stone-200 bg-stone-50/60",
        "dark:border-stone-700 dark:bg-stone-900/40",
        className
      )}
    >
      {/* Icon */}
      {Icon && (
        <span
          aria-hidden="true"
          className="mb-4 flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
        >
          <Icon className="size-6" />
        </span>
      )}

      {/* Title */}
      <h3 className="font-serif text-lg font-bold text-stone-900 sm:text-xl dark:text-stone-50">
        {title}
      </h3>

      {/* Message */}
      {message && (
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          {message}
        </p>
      )}

      {/* Action */}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}