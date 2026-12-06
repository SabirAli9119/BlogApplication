import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { ApiError } from "@/lib/api";
import { isEmail } from "@/lib/forms";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/forms/TextField";
import PasswordField from "@/components/forms/PasswordField";
import ResendVerification from "@/components/auth/ResendVerification";

// Decide what extra help to offer, from the code and message the server sent
function classify(error) {
  const text = `${error.code ?? ""} ${error.message ?? ""}`;
  if (/verif/i.test(text)) return "unverified";
  if (/suspend|banned|\bban\b/i.test(text)) return "blocked";
  return "other";
}

export default function Login() {
  useDocumentTitle("Log in");
  const { login } = useAuth();
  const location = useLocation();
  const cameFromProtectedPage = Boolean(location.state?.from);

  const [form, setForm] = useState({ identifier: "", password: "" });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const onSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await login(form.identifier.trim(), form.password);
      toast.success("Welcome back!");
      // No redirect here: <GuestOnly> notices the new user and sends them onward
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError("Something went wrong. Please try again."));
      setSubmitting(false);
    }
  };

  const kind = error ? classify(error) : null;
  const reportId = error?.details?.reportId ?? error?.details?.report ?? null;

  return (
    <>
      <h1 className="font-serif text-2xl font-bold">Welcome back</h1>
      <p className="mt-1 text-sm text-zinc-600">Log in with your email or username.</p>

      {cameFromProtectedPage && !error && (
        <Alert tone="info" className="mt-4">
          Please log in to continue.
        </Alert>
      )}

      {error && (
        <Alert tone="error" className="mt-4">
          {error.message}
        </Alert>
      )}

      {kind === "unverified" && (
        <ResendVerification defaultEmail={isEmail(form.identifier) ? form.identifier.trim() : ""} />
      )}

      {kind === "blocked" && (
        <p className="mt-3 text-sm text-zinc-700">
          Think this was a mistake?{" "}
          <Link
            to={reportId ? `/appeal?report=${reportId}` : "/appeal"}
            className="font-medium text-brand-700 hover:underline"
          >
            Appeal this decision
          </Link>
          .
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <TextField
          label="Email or username"
          name="identifier"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={form.identifier}
          onChange={update("identifier")}
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          required
          value={form.password}
          onChange={update("password")}
          labelAction={
            <Link to="/forgot-password" className="text-sm text-brand-700 hover:underline">
              Forgot password?
            </Link>
          }
        />
        <Button type="submit" loading={submitting} disabled={!form.identifier || !form.password} className="w-full">
          Log in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-600">
        New here?{" "}
        <Link to="/register" className="font-medium text-brand-700 hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}