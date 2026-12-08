  import { useState } from "react";
  import { Link, useLocation } from "react-router-dom";
  import { toast } from "sonner";
  import { ArrowRight } from "lucide-react";

  import { useAuth } from "@/hooks/useAuth";
  import { useDocumentTitle } from "@/hooks/useDocumentTitle";
  import { ApiError } from "@/lib/api";
  import { isEmail } from "@/lib/forms";

  import Alert from "@/components/ui/Alert";
  import Button from "@/components/ui/Button";
  import TextField from "@/components/forms/TextField";
  import PasswordField from "@/components/forms/PasswordField";
  import ResendVerification from "@/components/auth/ResendVerification";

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

    const update = (field) => (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
    };

    const onSubmit = async (event) => {
      event.preventDefault();
      if (submitting) return;
      setError(null);
      setSubmitting(true);

      try {
        await login(form.identifier.trim(), form.password);
        toast.success("Welcome back!");
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err
            : new ApiError("Something went wrong. Please try again.")
        );
        setSubmitting(false);
      }
    };

    const kind = error ? classify(error) : null;
    const reportId = error?.details?.reportId ?? error?.details?.report ?? null;

    return (
      <div className="w-full">
        {/* Header */}
        <div className="mb-8 text-center sm:text-left">
          <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
            Sign in
          </h1>
          <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
            Welcome back. Enter your details to access your account.
          </p>
        </div>

        {/* Notices */}
        {cameFromProtectedPage && !error && (
          <Alert tone="info" className="mb-5">
            Please log in to continue.
          </Alert>
        )}

        {error && (
          <Alert tone="error" className="mb-5">
            {error.message}
          </Alert>
        )}

        {kind === "unverified" && (
          <div className="mb-5">
            <ResendVerification
              defaultEmail={isEmail(form.identifier) ? form.identifier.trim() : ""}
            />
          </div>
        )}

        {kind === "blocked" && (
          <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            Think this was a mistake?{" "}
            <Link
              to={reportId ? `/appeal?report=${reportId}` : "/appeal"}
              className="font-bold underline underline-offset-4 hover:no-underline"
            >
              Appeal this decision
            </Link>
            .
          </p>
        )}

        {/* Form */}
        <form onSubmit={onSubmit} noValidate className="space-y-5">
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
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Forgot password?
              </Link>
            }
          />

          <Button
            type="submit"
            loading={submitting}
            disabled={!form.identifier.trim() || !form.password}
            className="w-full justify-center gap-2"
          >
            {submitting ? "Signing in…" : "Sign in"}
            {!submitting && <ArrowRight className="size-4" aria-hidden="true" />}
          </Button>
        </form>

        {/* Register CTA */}
        <div className="mt-8 text-center text-sm text-stone-500 dark:text-stone-400">
          Don&apos;t have an account?{" "}
          <Link
            to="/register"
            className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Create one now
          </Link>
        </div>
      </div>
    );
  }