import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, KeyRound, Mail } from "lucide-react";

import { api, ApiError } from "@/lib/api";
import { isEmail, mapFieldErrors, todayISO } from "@/lib/forms";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/forms/TextField";
import { cx } from "@/lib/utils";

export default function ForgotPassword() {
  useDocumentTitle("Forgot password");

  const [form, setForm] = useState({ email: "", dateOfBirth: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [sentMessage, setSentMessage] = useState(null);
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

  const onSubmit = async (event) => {
    event.preventDefault();

    const nextErrors = {};
    if (!isEmail(form.email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!form.dateOfBirth) {
      nextErrors.dateOfBirth = "Enter your date of birth.";
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      const response = await api.post("/auth/forgot-password", {
        email: form.email.trim(),
        dateOfBirth: form.dateOfBirth,
      });
      setSentMessage(response?.message || "Request received.");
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

  /* ----------------------------- Success state --------------------------- */

  if (sentMessage) {
    return (
      <div className="mx-auto max-w-md text-center">
        <span
          className={cx(
            "mx-auto flex size-14 items-center justify-center rounded-full",
            "bg-emerald-50 text-emerald-600",
            "dark:bg-emerald-500/10 dark:text-emerald-400"
          )}
        >
          <Mail className="size-7" aria-hidden="true" />
        </span>

        <h1 className="mt-4 font-serif text-2xl font-bold text-stone-900 dark:text-stone-50">
          Check your email
        </h1>

        <Alert tone="success" className="mt-5 text-left">
          {sentMessage}
        </Alert>

        <p className="mt-4 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          If the details match an account, a reset link is on its way. The link
          can only be used once and stops working after a short while.
        </p>

        <Button
          as={Link}
          to="/login"
          variant="secondary"
          className="mt-6 w-full"
        >
          Back to log in
        </Button>
      </div>
    );
  }

  /* ------------------------------- Form state ---------------------------- */

  return (
    <div>
      {/* Page header */}
      <div>
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
          <KeyRound
            className="size-5 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          Forgot your password?
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          Enter your email and date of birth and we&apos;ll send you a link to
          choose a new password.
        </p>
      </div>

      {/* Form error */}
      {formError && (
        <Alert tone="error" className="mt-4">
          {formError}
        </Alert>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          {...bind("email")}
        />

        <TextField
          label="Date of birth"
          type="date"
          max={todayISO()}
          autoComplete="bday"
          required
          hint="We ask for this to make sure it's really you."
          {...bind("dateOfBirth")}
        />

        <Button
          type="submit"
          loading={submitting}
          className="w-full"
        >
          Send reset link
        </Button>
      </form>

      {/* Sign-in link */}
      <p className="mt-6 text-center text-sm text-stone-600 dark:text-stone-400">
        Remembered it?{" "}
        <Link
          to="/login"
          className={cx(
            "inline-flex items-center gap-0.5 rounded-sm font-medium text-emerald-700",
            "underline-offset-2 transition-colors hover:underline",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
            "dark:text-emerald-400 dark:focus-visible:ring-offset-stone-900",
            "motion-reduce:transition-none"
          )}
        >
          Log in
          <ArrowLeft className="size-3" aria-hidden="true" />
        </Link>
      </p>
    </div>
  );
}