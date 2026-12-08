import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Scale, LogIn } from "lucide-react";

import { api, ApiError } from "@/lib/api";
import { isEmail, mapFieldErrors } from "@/lib/forms";
import { displayName } from "@/lib/user";
import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/forms/TextField";
import PasswordField from "@/components/forms/PasswordField";
import TextareaField from "@/components/forms/TextareaField";
import { cx } from "@/lib/utils";

export default function Appeal() {
  useDocumentTitle("Appeal a decision");

  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({
    reportId: searchParams.get("report") || "",
    email: "",
    password: "",
    message: "",
  });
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

    if (!/^[a-f0-9]{24}$/i.test(form.reportId.trim())) {
      nextErrors.reportId =
        "Enter the case reference exactly as you were given it.";
    }
    if (!form.message.trim()) {
      nextErrors.message =
        "Tell us why you think this decision should change.";
    }
    if (!user) {
      if (!isEmail(form.email)) {
        nextErrors.email = "Enter the email address of your account.";
      }
      if (!form.password) {
        nextErrors.password = "Enter your password so we know it's you.";
      }
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      const response = await api.post(
        `/reports/${form.reportId.trim()}/appeal`,
        {
          message: form.message.trim(),
          ...(user ? {} : { email: form.email.trim(), password: form.password }),
        }
      );
      setSentMessage(response?.message || "Your appeal has been sent.");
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
      <div className="mx-auto max-w-md">
        <div className="flex flex-col items-center text-center">
          <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <CheckCircle2 className="size-7" aria-hidden="true" />
          </span>

          <h1 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-50">
            Appeal sent
          </h1>
        </div>

        <Alert tone="success" className="mt-5">
          {sentMessage}
        </Alert>

        <p className="mt-4 text-center text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          A moderator will review it and you&apos;ll be told the outcome.
        </p>

        <Button
          as={Link}
          to="/"
          variant="secondary"
          className="mt-6 w-full"
        >
          Back to home
        </Button>
      </div>
    );
  }

  /* ------------------------------- Form state ---------------------------- */

  return (
    <div className="mx-auto max-w-xl">
      {/* Page header */}
      <div>
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
          <Scale
            className="size-6 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          Appeal a decision
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          If you believe a moderation decision was a mistake, explain why and
          we&apos;ll take another look.
        </p>
      </div>

      {/* Logged-in info */}
      {user && (
        <Alert tone="info" className="mt-4">
          <span className="inline-flex items-start gap-1.5">
            <LogIn
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span>
              You&apos;re logged in as{" "}
              <span className="font-semibold">{displayName(user)}</span>, so
              you only need to write your message.
            </span>
          </span>
        </Alert>
      )}

      {/* Form error */}
      {formError && (
        <Alert tone="error" className="mt-4">
          {formError}
        </Alert>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <TextField
          label="Case reference"
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          hint="It identifies the decision you're appealing."
          required
          {...bind("reportId")}
        />

        {!user && (
          <>
            <TextField
              label="Account email"
              type="email"
              autoComplete="email"
              required
              {...bind("email")}
            />

            <PasswordField
              label="Account password"
              autoComplete="current-password"
              required
              {...bind("password")}
            />
          </>
        )}

        <TextareaField
          label="Your message"
          rows={5}
          required
          hint="Be specific: what was the decision, and why do you think it should change?"
          {...bind("message")}
        />

        <Button
          type="submit"
          loading={submitting}
          className="w-full"
        >
          Send appeal
        </Button>
      </form>
    </div>
  );
}