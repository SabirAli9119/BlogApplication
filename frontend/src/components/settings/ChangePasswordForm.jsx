import { useId, useMemo, useState } from "react";
import { toast } from "sonner";

import { useChangePassword } from "@/queries/settings";
import { ApiError } from "@/lib/api";
import { mapFieldErrors } from "@/lib/forms";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import PasswordField from "@/components/forms/PasswordField";
import { cx } from "@/lib/utils";

const EMPTY = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

/* ---------------------------- Password strength --------------------------- */

function evaluate(value) {
  return [
    { id: "length", label: "At least 8 characters", pass: value.length >= 8 },
    { id: "lower", label: "One lowercase letter", pass: /[a-z]/.test(value) },
    { id: "upper", label: "One uppercase letter", pass: /[A-Z]/.test(value) },
    { id: "number", label: "One number", pass: /\d/.test(value) },
    { id: "symbol", label: "One symbol (recommended)", pass: /[^A-Za-z0-9]/.test(value) },
  ];
}

function StrengthHint({ value }) {
  const rules = useMemo(() => evaluate(value), [value]);
  const passed = rules.filter((r) => r.pass).length;
  const strength = passed <= 2 ? "weak" : passed <= 4 ? "medium" : "strong";

  if (!value) return null;

  const tone = {
    weak: { bar: "bg-amber-400", text: "text-amber-600 dark:text-amber-400", label: "Weak" },
    medium: { bar: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400", label: "Medium" },
    strong: { bar: "bg-emerald-600", text: "text-emerald-700 dark:text-emerald-300", label: "Strong" },
  }[strength];

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex items-center gap-2">
        <div className="flex h-1.5 flex-1 gap-1">
          {rules.map((rule) => (
            <span
              key={rule.id}
              className={cx(
                "h-full flex-1 rounded-full transition-colors duration-200",
                rule.pass ? tone.bar : "bg-stone-200 dark:bg-stone-700"
              )}
            />
          ))}
        </div>
        <span className={cx("text-[11px] font-semibold uppercase tracking-wide", tone.text)}>
          {tone.label}
        </span>
      </div>
    </div>
  );
}

/* --------------------------------- Form ----------------------------------- */

export default function ChangePasswordForm() {
  const change = useChangePassword();
  const formId = useId();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);

  const bind = (field) => ({
    value: form[field],
    error: errors[field],
    onChange: (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
      // Clear this field's error as soon as the user starts fixing it
      if (errors[field]) {
        setErrors((current) => ({ ...current, [field]: undefined }));
      }
    },
  });

  const onSubmit = async (event) => {
    event.preventDefault();

    const next = {};
    if (!form.currentPassword)
      next.currentPassword = "Enter your current password.";
    if (form.newPassword.length < 8)
      next.newPassword = "Use at least 8 characters.";
    if (form.newPassword === form.currentPassword)
      next.newPassword = "Your new password must be different from your current one.";
    if (form.confirmPassword !== form.newPassword)
      next.confirmPassword = "The passwords don't match.";

    setErrors(next);
    setFormError(null);

    if (Object.keys(next).length > 0) return;

    try {
      await change.mutateAsync(form);
      toast.success("Password changed. Your other devices were signed out.");
      setForm(EMPTY);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(mapFieldErrors(error.details));
        setFormError(error.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {formError && <Alert tone="error">{formError}</Alert>}

      <PasswordField
        label="Current password"
        autoComplete="current-password"
        required
        {...bind("currentPassword")}
      />

      <div>
        <PasswordField
          label="New password"
          autoComplete="new-password"
          required
          hint="Use 8 or more characters. Mixing upper and lower case letters, numbers and symbols makes it stronger."
          {...bind("newPassword")}
        />
        <StrengthHint value={form.newPassword} />
      </div>

      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        required
        {...bind("confirmPassword")}
      />

      <div className="flex justify-end pt-1">
        <Button type="submit" loading={change.isPending}>
          Change password
        </Button>
      </div>
    </form>
  );
}