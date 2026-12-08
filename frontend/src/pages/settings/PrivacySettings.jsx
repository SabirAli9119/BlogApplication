import { ShieldCheck } from "lucide-react";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import PreferenceGroup from "@/components/settings/PreferenceGroup";

export default function PrivacySettings() {
  useDocumentTitle("Privacy settings");

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
          <ShieldCheck
            className="size-6 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          Privacy settings
        </h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          Control who can see your profile and what you share.
        </p>
      </div>

      {/* Visibility preferences */}
      <PreferenceGroup
        group="privacy"
        title="Who can see what"
        description="Changes are saved as soon as you switch them."
      />

      {/* Cookie preferences */}
      <PreferenceGroup
        group="cookies"
        title="Cookies"
        description="Choose which optional cookies you're comfortable with."
      />
    </div>
  );
}