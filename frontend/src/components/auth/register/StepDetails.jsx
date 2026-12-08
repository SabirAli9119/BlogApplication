import { Link } from "react-router-dom";
import { Check, X, Loader2, Info, Sparkles } from "lucide-react";

import TextField from "@/components/forms/TextField";
import SelectField from "@/components/forms/SelectField";
import { GENDER_OPTIONS } from "@/config/registration";
import { todayISO } from "@/lib/forms";
import { cx } from "@/lib/utils";

/* ---------------------------- Username status ----------------------------- */

function UsernameStatus({ check }) {
  if (!check || check.state === "idle") return null;

  const base =
    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors";

  if (check.state === "checking") {
    return (
      <span
        aria-live="polite"
        className={cx(base, "bg-stone-100 text-stone-600 dark:bg-stone-800/60 dark:text-stone-300")}
      >
        <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        Checking availability…
      </span>
    );
  }

  if (check.state === "available") {
    return (
      <span
        aria-live="polite"
        className={cx(base, "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300")}
      >
        <Check className="size-3.5" aria-hidden="true" />
        Username available
      </span>
    );
  }

  if (check.state === "unavailable") {
    return (
      <span
        aria-live="polite"
        className={cx(base, "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300")}
      >
        <X className="size-3.5" aria-hidden="true" />
        {check.reason || "Username isn't available"}
      </span>
    );
  }

  return null;
}

/* --------------------------------- Step ---------------------------------- */

export default function StepDetails({ values, errors, onChange, usernameCheck }) {
  const bind = (field) => ({
    value: values[field] ?? "",
    error: errors[field],
    onChange: (event) => onChange(field, event.target.value),
  });

  const usernameHintId = "username-hint";
  const usernameStatusId = "username-status";

  return (
    <div className="space-y-6">
      {/* Section header */}
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900 dark:text-stone-50">
          <Sparkles className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          Your details
        </h2>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Tell us a bit about yourself. This only takes a minute.
        </p>
      </div>

      {/* Name row */}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="First name" autoComplete="given-name" required {...bind("firstName")} />
        <TextField label="Last name" autoComplete="family-name" required {...bind("lastName")} />
      </div>

      {/* Username — hint + live status */}
      <div>
        <TextField
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          hint="Your public name, shown as @username."
          aria-describedby={`${usernameHintId} ${usernameStatusId}`}
          {...bind("username")}
        />

        <p id={usernameHintId} className="sr-only">
          Use letters, numbers, and underscores only.
        </p>

        <div
          id={usernameStatusId}
          aria-live="polite"
          aria-atomic="true"
          className="mt-2 min-h-[1.5rem] text-xs"
        >
          {!errors.username && <UsernameStatus check={usernameCheck} />}
        </div>
      </div>

      {/* Email */}
      <TextField label="Email" type="email" autoComplete="email" required {...bind("email")} />

      {/* Date of birth — with explanation */}
      <div>
        <TextField
          label="Date of birth"
          type="date"
          max={todayISO()}
          autoComplete="bday"
          required
          {...bind("dateOfBirth")}
        />
        <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-stone-50 px-3 py-2 text-xs leading-relaxed text-stone-600 dark:bg-stone-800/50 dark:text-stone-300">
          <Info className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>
            You must be at least 13 years old to create an account. See our{" "}
            <Link
              to="/privacy"
              className="font-semibold text-emerald-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:text-emerald-400 dark:focus-visible:ring-offset-stone-900"
            >
              privacy policy
            </Link>
            .
          </span>
        </p>
      </div>

      {/* Gender */}
      <SelectField label="Gender" options={GENDER_OPTIONS} {...bind("gender")} />

      {/* Required note */}
      <p className="flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
        <span aria-hidden="true" className="font-semibold text-rose-500">*</span>
        All fields are required.
      </p>
    </div>
  );
}