import {
  AlertCircle,
  CheckCircle2,
  Info,
  AlertTriangle,
} from "lucide-react";

import { cx } from "@/lib/utils";

/* --------------------------------- Tones ---------------------------------- */

const TONES = {
  error: {
    wrapper:
      "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200",
    icon: AlertCircle,
  },
  success: {
    wrapper:
      "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200",
    icon: CheckCircle2,
  },
  info: {
    wrapper:
      "border-stone-200 bg-stone-50 text-stone-800 dark:border-stone-700 dark:bg-stone-800/60 dark:text-stone-200",
    icon: Info,
  },
  warning: {
    wrapper:
      "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200",
    icon: AlertTriangle,
  },
};

/* --------------------------------- Alert ---------------------------------- */

export default function Alert({ tone = "info", title, children, className }) {
  const config = TONES[tone] ?? TONES.info;
  const Icon = config.icon;

  // Use the more assertive role only for true errors
  const role = tone === "error" ? "alert" : "status";

  return (
    <div
      role={role}
      className={cx(
        "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm",
        config.wrapper,
        className
      )}
    >
      <Icon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0"
      />

      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && (
          <div className={cx(title && "mt-1", "leading-relaxed")}>
            {children}
          </div>
        )}
      </div>
    </div>
  );
}