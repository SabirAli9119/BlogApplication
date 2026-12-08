import { Bell, ShieldCheck } from "lucide-react";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import PreferenceGroup from "@/components/settings/PreferenceGroup";
import { cx } from "@/lib/utils";

/* --------------------------- Security notice ------------------------------ */

function SecurityNotice() {
  return (
    <div
      className={cx(
        "flex items-start gap-3 rounded-xl border p-4 text-sm",
        "border-amber-200/70 bg-amber-50/60 text-stone-700",
        "dark:border-amber-500/20 dark:bg-amber-500/[0.06] dark:text-stone-300"
      )}
    >
      <ShieldCheck
        className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
        aria-hidden="true"
      />
      <p className="leading-relaxed">
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Security alerts
        </span>{" "}
        — such as a sign-in from a new place — are always sent, whatever you
        choose below.
      </p>
    </div>
  );
}

/* -------------------------- Notification settings ------------------------- */

export default function NotificationSettings() {
  useDocumentTitle("Notification settings");

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
          <Bell
            className="size-6 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          Notification settings
        </h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          Choose what you want to hear about and when.
        </p>
      </div>

      {/* Security notice — non-negotiable alerts */}
      <SecurityNotice />

      {/* Preferences */}
      <PreferenceGroup
        group="notifications"
        title="What you want to hear about"
        description="Changes are saved as soon as you switch them."
      />
    </div>
  );
}