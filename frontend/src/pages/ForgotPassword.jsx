import { useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "@/lib/api";
import { isEmail, mapFieldErrors, todayISO } from "@/lib/forms";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/forms/TextField";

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
    onChange: (event) => setForm((current) => ({ ...current, [field]: event.target.value })),
  });

  const onSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!isEmail(form.email)) nextErrors.email = "Enter a valid email address.";
    if (!form.dateOfBirth) nextErrors.dateOfBirth = "Enter your date of birth.";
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

  if (sentMessage) {
    return (
      <>
        <h1 className="font-serif text-2xl font-bold">Check your email</h1>
        <Alert tone="success" className="mt-4">
          {sentMessage}
        </Alert>
        <p className="mt-4 text-sm text-zinc-600">
          If the details match an account, a reset link is on its way. The link can only be used once and stops
          working after a short while.
        </p>
        <Button as={Link} to="/login" variant="secondary" className="mt-6 w-full">
          Back to log in
        </Button>
      </>
    );
  }

  return (
    <>
      <h1 className="font-serif text-2xl font-bold">Forgot your password?</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Enter your email and date of birth and we'll send you a link to choose a new password.
      </p>

      {formError && (
        <Alert tone="error" className="mt-4">
          {formError}
        </Alert>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        <TextField label="Email" type="email" autoComplete="email" {...bind("email")} />
        <TextField
          label="Date of birth"
          type="date"
          max={todayISO()}
          autoComplete="bday"
          hint="We ask for this to make sure it's really you."
          {...bind("dateOfBirth")}
        />
        <Button type="submit" loading={submitting} className="w-full">
          Send reset link
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-600">
        Remembered it?{" "}
        <Link to="/login" className="font-medium text-brand-700 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}