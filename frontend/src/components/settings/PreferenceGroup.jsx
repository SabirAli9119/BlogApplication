import { useId } from "react";
import { ChevronDown } from "lucide-react";

import { FIELD_HINTS, FIELD_LABELS, FIELD_OPTIONS } from "@/config/preferences";
import { humanize } from "@/lib/dashboard";
import { isPlainObject } from "@/lib/settings";
import { usePreferences, useUpdatePreferences } from "@/queries/settings";
import Alert from "@/components/ui/Alert";
import Skeleton from "@/components/ui/Skeleton";
import Switch from "@/components/ui/Switch";
import SettingsSection from "./SettingsSection";
import { cx } from "@/lib/utils";

// bookkeeping fields, and location consent (which has its own page)
const HIDDEN = /location.*consent|^_?id$|^user$|^__v$|createdAt|updatedAt/i;

/* ------------------------------- Choice row ------------------------------- */

function ChoiceRow({ label, hint, value, options, onChange, disabled }) {
  const id = useId();

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className="text-sm font-medium text-stone-700 dark:text-stone-200"
        >
          {label}
        </label>
        {hint && (
          <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            {hint}
          </p>
        )}
      </div>

      <div className="relative shrink-0">
        <select
          id={id}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className={cx(
            "h-10 min-w-[8.5rem] appearance-none rounded-lg border pl-3 pr-8 text-sm",
            "border-stone-300 bg-white text-stone-900",
            "outline-none transition-colors duration-150 motion-reduce:transition-none",
            "hover:border-stone-400",
            "focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25",
            "disabled:cursor-not-allowed disabled:opacity-60",
            "dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100",
            "dark:hover:border-stone-600",
            "dark:focus:border-emerald-400 dark:focus:ring-emerald-400/25"
          )}
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {humanize(option)}
            </option>
          ))}
        </select>

        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-stone-500 dark:text-stone-400"
        />
      </div>
    </div>
  );
}

/* --------------------------------- Fields --------------------------------- */

// Draws every setting in an object: switches for on/off, nested groups, choices
function Fields({ group, value, path, onChange, saving }) {
  return Object.entries(value)
    .filter(([key]) => !HIDDEN.test(key))
    .map(([key, entry]) => {
      const fullPath = [...path, key];
      const name = `${group}.${fullPath.join(".")}`;
      const label = FIELD_LABELS[name] ?? humanize(key);
      const hint = FIELD_HINTS[name];

      /* Boolean → switch */
      if (typeof entry === "boolean") {
        return (
          <Switch
            key={name}
            label={label}
            description={hint}
            checked={entry}
            onChange={(next) => onChange(fullPath, next)}
          />
        );
      }

      /* Nested object → sub-fieldset */
      if (isPlainObject(entry)) {
        return (
          <fieldset
            key={name}
            className="border-t border-stone-100 pt-3 dark:border-stone-800"
          >
            <legend className="mb-1 text-sm font-semibold text-stone-700 dark:text-stone-200">
              {label}
            </legend>
            <Fields
              group={group}
              value={entry}
              path={fullPath}
              onChange={onChange}
              saving={saving}
            />
          </fieldset>
        );
      }

      /* String with fixed options → dropdown */
      if (typeof entry === "string" && FIELD_OPTIONS[name]) {
        return (
          <ChoiceRow
            key={name}
            label={label}
            hint={hint}
            value={entry}
            options={FIELD_OPTIONS[name]}
            onChange={(next) => onChange(fullPath, next)}
            disabled={saving}
          />
        );
      }

      /* Plain scalar → read-only display */
      if (typeof entry === "string" || typeof entry === "number") {
        return (
          <div
            key={name}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm"
          >
            <span className="font-medium text-stone-700 dark:text-stone-200">
              {label}
            </span>
            <span className="text-stone-500 dark:text-stone-400">
              {String(entry)}
            </span>
          </div>
        );
      }

      return null;
    });
}

/* ----------------------------- Preference group --------------------------- */

export default function PreferenceGroup({ group, title, description }) {
  const preferences = usePreferences();
  const update = useUpdatePreferences();
  const value = preferences.data?.[group];

  return (
    <SettingsSection title={title} description={description}>
      {/* Loading */}
      {preferences.isLoading && (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-4 py-2"
            >
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-6 w-11 rounded-full" />
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {preferences.isError && (
        <Alert tone="error">
          <span className="flex flex-wrap items-center gap-2">
            {preferences.error.message}
            <button
              type="button"
              onClick={() => preferences.refetch()}
              className={cx(
                "rounded-md px-2 py-0.5 font-medium text-emerald-700",
                "underline decoration-emerald-700/30 underline-offset-2",
                "transition-colors hover:bg-emerald-50 hover:decoration-emerald-700",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "dark:text-emerald-400 dark:decoration-emerald-400/30",
                "dark:hover:bg-emerald-500/10 dark:hover:decoration-emerald-400",
                "dark:focus-visible:ring-offset-stone-900",
                "motion-reduce:transition-none"
              )}
            >
              Try again
            </button>
          </span>
        </Alert>
      )}

      {/* Empty / unavailable */}
      {preferences.isSuccess && !isPlainObject(value) && (
        <p className="rounded-lg border border-dashed border-stone-200 bg-stone-50/60 px-3 py-3 text-sm text-stone-500 dark:border-stone-700 dark:bg-stone-800/40 dark:text-stone-400">
          These settings aren&rsquo;t available right now.
        </p>
      )}

      {/* Fields */}
      {isPlainObject(value) && (
        <div className="divide-y divide-stone-100 dark:divide-stone-800">
          <Fields
            group={group}
            value={value}
            path={[]}
            onChange={(path, next) =>
              update.mutate({ group, path, value: next })
            }
            saving={update.isPending}
          />
        </div>
      )}
    </SettingsSection>
  );
}