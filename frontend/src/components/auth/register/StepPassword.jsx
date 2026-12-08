import { useId, useMemo } from "react";
import { Check, X, ShieldCheck } from "lucide-react";

import PasswordField from "@/components/forms/PasswordField";
import { cx } from "@/lib/utils";

/* -------------------------- Password requirements ------------------------- */

function evaluatePassword(value) {
  return [
    { id: "length", label: "At least 8 characters", pass: value.length >= 8 },
    { id: "lower", label: "One lowercase letter", pass: /[a-z]/.test(value) },
    { id: "upper", label: "One uppercase letter", pass: /[A-Z]/.test(value) },
    { id: "number", label: "One number", pass: /\d/.test(value) },
    { id: "symbol", label: "One symbol (recommended)", pass: /[^A-Za-z0-9]/.test(value) },
  ];
}

/* ---------------------------- Requirement list ---------------------------- */

function PasswordRequirements({ value }) {
  const rules = useMemo(() => evaluatePassword(value), [value]);
  const passed = rules.filter((rule) => rule.pass).length;

  const strength = passed <= 2 ? "weak" : passed <= 4 ? "medium" : "strong";

  const strengthLabel = {
    weak: "Weak",
    medium: "Medium",
    strong: "Strong",
  }[strength];

  return (
    <div className="mt-3 space-y-3">
      {/* Strength bar + label */}
      <div className="flex items-center gap-3">
        <div
          className="flex h-1.5 flex-1 gap-1"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={rules.length}
          aria-valuenow={passed}
          aria-label="Password strength"
        >
          {rules.map((rule) => (
            <span
              key={rule.id}
              aria-hidden="true"
              className={cx(
                "h-full flex-1 rounded-full transition-colors duration-300 motion-reduce:transition-none",
                rule.pass
                  ? strength === "weak"
                    ? "bg-amber-400"
                    : strength === "medium"
                      ? "bg-emerald-500"
                      : "bg-emerald-600"
                  : "bg-stone-200 dark:bg-stone-700"
              )}
            />
          ))}
        </div>

        <span
          className={cx(
            "w-16 text-right text-[11px] font-semibold uppercase tracking-wide transition-colors",
            passed === 0 && "opacity-0",
            strength === "weak" && "text-amber-600 dark:text-amber-400",
            strength === "medium" && "text-emerald-600 dark:text-emerald-400",
            strength === "strong" && "text-emerald-700 dark:text-emerald-300"
          )}
        >
          {strengthLabel}
        </span>
      </div>

      {/* Requirement checklist */}
      <ul className="grid gap-1.5 text-xs sm:grid-cols-2">
        {rules.map((rule) => (
          <li
            key={rule.id}
            className={cx(
              "flex items-center gap-1.5 transition-colors duration-150 motion-reduce:transition-none",
              rule.pass
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-stone-500 dark:text-stone-400"
            )}
          >
            <span
              className={cx(
                "flex size-4 shrink-0 items-center justify-center rounded-full transition-colors",
                rule.pass
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                  : "bg-stone-100 text-stone-400 dark:bg-stone-800 dark:text-stone-500"
              )}
            >
              {rule.pass ? (
                <Check className="size-2.5" aria-hidden="true" strokeWidth={3} />
              ) : (
                <X className="size-2.5" aria-hidden="true" strokeWidth={3} />
              )}
            </span>
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* --------------------------------- Step ---------------------------------- */

export default function StepPassword({ values, errors, onChange }) {
  const passwordId = useId();
  const confirmId = useId();

  const password = values.password ?? "";
  const confirmPassword = values.confirmPassword ?? "";

  const bind = (field) => ({
    value: values[field] ?? "",
    error: errors[field],
    onChange: (event) => onChange(field, event.target.value),
  });

  const confirmMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <div className="space-y-6">
      {/* Section header */}
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900 dark:text-stone-50">
          <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          Secure your account
        </h2>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Choose a strong password you don't use anywhere else.
        </p>
      </div>

      {/* Password + requirements */}
      <div>
        <PasswordField
          id={passwordId}
          label="Password"
          autoComplete="new-password"
          required
          hint="Use 8 or more characters. Mixing upper and lower case letters, numbers and symbols makes it stronger."
          {...bind("password")}
        />

        <PasswordRequirements value={password} />
      </div>

      {/* Confirm */}
      <PasswordField
        id={confirmId}
        label="Confirm password"
        autoComplete="new-password"
        required
        error={
          errors.confirmPassword ||
          (confirmMismatch ? "Passwords don't match." : undefined)
        }
        {...bind("confirmPassword")}
      />
    </div>
  );
}