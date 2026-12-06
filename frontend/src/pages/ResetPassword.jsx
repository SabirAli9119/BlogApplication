import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { mapFieldErrors } from "@/lib/forms";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import PasswordField from "@/components/forms/PasswordField";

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
    onChange: (event) => setForm((current) => ({ ...current, [field]: event.target.value })),
  });

  if (!token) {
    return (
      <>
        <h1 className="font-serif text-2xl font-bold">This link isn't complete</h1>
        <Alert tone="error" className="mt-4">
          The reset link is missing its token. Open the link from your email again, or ask for a new one.
        </Alert>
        <Button as={Link} to="/forgot-password" className="mt-6 w-full">
          Get a new link
        </Button>
      </>
    );
  }

  if (done) {
    return (
      <>
        <h1 className="font-serif text-2xl font-bold">Password updated</h1>
        <Alert tone="success" className="mt-4">
          Your password has been changed. For your safety you've been signed out everywhere, so log in again with
          the new password.
        </Alert>
        <Button as={Link} to="/login" className="mt-6 w-full">
          Log in
        </Button>
      </>
    );
  }

  const onSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.password) nextErrors.password = "Enter a new password.";
    if (form.confirmPassword !== form.password) nextErrors.confirmPassword = "The passwords don't match.";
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

  return (
    <>
      <h1 className="font-serif text-2xl font-bold">Choose a new password</h1>
      <p className="mt-1 text-sm text-zinc-600">Pick something you haven't used before.</p>

      {formError && (
        <Alert tone="error" className="mt-4">
          {formError}{" "}
          <Link to="/forgot-password" className="font-medium underline">
            Request a new link
          </Link>
        </Alert>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        <PasswordField
          label="New password"
          autoComplete="new-password"
          hint="Use 8 or more characters. Mixing upper and lower case letters, numbers and symbols makes it stronger."
          {...bind("password")}
        />
        <PasswordField label="Confirm new password" autoComplete="new-password" {...bind("confirmPassword")} />
        <Button type="submit" loading={submitting} className="w-full">
          Update password
        </Button>
      </form>
    </>
  );
}