import { ShieldCheck } from "lucide-react";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useSecurityOverview } from "@/queries/security";
import { extractTotals, prioritize } from "@/lib/dashboard";
import StatCard from "@/components/dashboard/StatCard";
import DevJson from "@/components/dashboard/DevJson";
import ActivitySection from "@/components/settings/ActivitySection";
import ChangePasswordForm from "@/components/settings/ChangePasswordForm";
import LoginHistorySection from "@/components/settings/LoginHistorySection";
import SessionsSection from "@/components/settings/SessionsSection";
import SettingsSection from "@/components/settings/SettingsSection";

/* ------------------------------ Stat tones -------------------------------- */

const STAT_TONES = ["emerald", "blue", "violet"];

/* -------------------------- Security settings ----------------------------- */

export default function SecuritySettings() {
  useDocumentTitle("Security settings");

  const overview = useSecurityOverview();
  const totals = prioritize(extractTotals(overview.data));

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
          <ShieldCheck
            className="size-6 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          Security settings
        </h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          Manage your password, sessions, and account activity.
        </p>
      </div>

      {/* Security overview stats */}
      {totals.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          {totals.slice(0, 3).map((entry, index) => (
            <StatCard
              key={entry.key}
              label={entry.label}
              value={entry.value}
              color={STAT_TONES[index % STAT_TONES.length]}
            />
          ))}
        </div>
      )}

      {/* Change password */}
      <SettingsSection
        title="Change your password"
        description="You'll stay signed in here. Every other device is signed out."
      >
        <ChangePasswordForm />
      </SettingsSection>

      {/* Sessions, history, activity */}
      <SessionsSection />
      <LoginHistorySection />
      <ActivitySection />

      <DevJson
        data={overview.data}
        label="Security overview, raw answer (development only)"
      />
    </div>
  );
}