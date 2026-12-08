import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, KeyRound, ArrowLeft } from "lucide-react";

import { api, ApiError } from "@/lib/api";
import { mapFieldErrors } from "@/lib/forms";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import PasswordField from "@/components/forms/PasswordField";
import { cx } from "@/lib/utils";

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
    <div className="mt-2 flex items-center gap-2">
      <div className="flex h-1.5 flex-1 gap-1">
        {rules.map((rule) => (
          <span
            key={rule.id}
            className={cx(
              "h-full flex-1 rounded-full transition-colors duration-200 motion-reduce:transition-none",
              rule.pass ? tone.bar : "bg-stone-200 dark:bg-stone-700"
            )}
          />
        ))}
      </div>
      <span className={cx("text-[11px] font-semibold uppercase tracking-wide", tone.text)}>
        {tone.label}
      </span>
    </div>
  );
}

/* ------------------------------ Reset password ----------------------------- */

export default function ResetPassword() {
  useDocumentTitle("Choose a new password");

  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const bind = (field) => ({
    value: form[field],
    error: errors[field],
    onChange: (event) => {
      setForm((current) => ({
        ...current,
        [field]: event.target.value,
      }));
      if (errors[field]) {
        setErrors((current) => ({ ...current, [field]: undefined }));
      }
    },
  });

  /* --------------------------- Missing token --------------------------- */

  if (!token) {
    return (
      <div className="mx-auto max-w-md text-center">
        <span
          className={cx(
            "mx-auto flex size-14 items-center justify-center rounded-full",
            "bg-rose-50 text-rose-600",
            "dark:bg-rose-500/10 dark:text-rose-400"
          )}
        >
          <AlertTriangle className="size-7" aria-hidden="true" />
        </span>

        <h1 className="mt-4 font-serif text-2xl font-bold text-stone-900 dark:text-stone-50">
          This link isn&apos;t complete
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          The reset link is missing its token. Open the link from your email
          again, or ask for a new one.
        </p>

        <Button
          as={Link}
          to="/forgot-password"
          className="mt-6 w-full justify-center"
        >
          Get a new link
        </Button>
      </div>
    );
  }

  /* ------------------------------ Success ----------------------------- */

  if (done) {
    return (
      <div className="mx-auto max-w-md text-center">
        <span
          className={cx(
            "mx-auto flex size-14 items-center justify-center rounded-full",
            "bg-emerald-50 text-emerald-600",
            "dark:bg-emerald-500/10 dark:text-emerald-400"
          )}
        >
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>

        <h1 className="mt-4 font-serif text-2xl font-bold text-stone-900 dark:text-stone-50">
          Password updated
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          Your password has been changed. For your safety you&apos;ve been
          signed out everywhere, so log in again with the new password.
        </p>

        <Button as={Link} to="/login" className="mt-6 w-full justify-center">
          Log in
        </Button>
      </div>
    );
  }

  /* ------------------------------- Submit ----------------------------- */

  const onSubmit = async (event) => {
    event.preventDefault();

    const nextErrors = {};
    if (!form.password) nextErrors.password = "Enter a new password.";
    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = "The passwords don't match.";
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      await api.post("/auth/reset-password", {
        token,
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      toast.success("Password updated");
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(mapFieldErrors(err.details));
        setFormError(err.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  /* -------------------------------- Form ------------------------------ */

  return (
    <div>
      {/* Header */}
      <div>
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
          <KeyRound
            className="size-5 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          Choose a new password
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          Pick something you haven&apos;t used before.
        </p>
      </div>

      {/* Form error */}
      {formError && (
        <Alert tone="error" className="mt-4">
          <span className="flex flex-wrap items-center gap-2">
            <span>{formError}</span>
            <Link
              to="/forgot-password"
              className={cx(
                "rounded-md px-2 py-0.5 font-medium text-emerald-700",
                "underline decoration-emerald-700/30 underline-offset-2",
                "transition-colors hover:bg-emerald-50 hover:decoration-emerald-700",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "dark:text-emerald-400 dark:decoration-emerald-400/30",
                "dark:hover:bg-emerald-500/10",
                "dark:focus-visible:ring-offset-stone-900",
                "motion-reduce:transition-none"
              )}
            >
              Request a new link
            </Link>
          </span>
        </Alert>
      )}

      {/* Form */}
      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <div>
          <PasswordField
            label="New password"
            autoComplete="new-password"
            required
            hint="Use 8 or more characters. Mixing upper and lower case letters, numbers and symbols makes it stronger."
            {...bind("password")}
          />
          <StrengthHint value={form.password} />
        </div>

        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          required
          {...bind("confirmPassword")}
        />

        <Button
          type="submit"
          loading={submitting}
          className="w-full justify-center"
        >
          Update password
        </Button>
      </form>

      {/* Back to login */}
      <p className="mt-6 text-center text-sm text-stone-600 dark:text-stone-400">
        <Link
          to="/login"
          className={cx(
            "inline-flex items-center gap-1 rounded-sm font-medium text-emerald-700",
            "underline-offset-2 transition-colors hover:underline",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
            "dark:text-emerald-400 dark:focus-visible:ring-offset-stone-900",
            "motion-reduce:transition-none"
          )}
        >
          <ArrowLeft className="size-3" aria-hidden="true" />
          Back to log in
        </Link>
      </p>
    </div>
  );
}