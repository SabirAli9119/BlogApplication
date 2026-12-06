import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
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
    onChange: (event) => setForm((current) => ({ ...current, [field]: event.target.value })),
  });

  const onSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!/^[a-f0-9]{24}$/i.test(form.reportId.trim())) {
      nextErrors.reportId = "Enter the case reference exactly as you were given it.";
    }
    if (!form.message.trim()) nextErrors.message = "Tell us why you think this decision should change.";
    if (!user) {
      if (!isEmail(form.email)) nextErrors.email = "Enter the email address of your account.";
      if (!form.password) nextErrors.password = "Enter your password so we know it's you.";
    }
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await api.post(`/reports/${form.reportId.trim()}/appeal`, {
        message: form.message.trim(),
        ...(user ? {} : { email: form.email.trim(), password: form.password }),
      });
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

  if (sentMessage) {
    return (
      <>
        <h1 className="font-serif text-2xl font-bold">Appeal sent</h1>
        <Alert tone="success" className="mt-4">
          {sentMessage}
        </Alert>
        <p className="mt-4 text-sm text-zinc-600">A moderator will review it and you'll be told the outcome.</p>
        <Button as={Link} to="/" variant="secondary" className="mt-6 w-full">
          Back to home
        </Button>
      </>
    );
  }

  return (
    <>
      <h1 className="font-serif text-2xl font-bold">Appeal a decision</h1>
      <p className="mt-1 text-sm text-zinc-600">
        If you believe a moderation decision was a mistake, explain why and we'll take another look.
      </p>

      {user && (
        <Alert tone="info" className="mt-4">
          You're logged in as {displayName(user)}, so you only need to write your message.
        </Alert>
      )}

      {formError && (
        <Alert tone="error" className="mt-4">
          {formError}
        </Alert>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        <TextField
          label="Case reference"
          spellCheck={false}
          autoCapitalize="none"
          hint="It identifies the decision you're appealing."
          {...bind("reportId")}
        />
        {!user && (
          <>
            <TextField label="Account email" type="email" autoComplete="email" {...bind("email")} />
            <PasswordField label="Account password" autoComplete="current-password" {...bind("password")} />
          </>
        )}
        <TextareaField label="Your message" rows={5} {...bind("message")} />
        <Button type="submit" loading={submitting} className="w-full">
          Send appeal
        </Button>
      </form>
    </>
  );
}