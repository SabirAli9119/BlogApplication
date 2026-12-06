import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { ApiError } from "@/lib/api";
import Button from "@/components/ui/Button";

const inputClass =
  "mt-1 h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/30";

export default function Login() {
  useDocumentTitle("Log in");
  const { login } = useAuth();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(form.identifier.trim(), form.password);
      toast.success("Welcome back!");
      // No redirect here: <GuestOnly> notices the new user and sends them onward
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <>
      <h1 className="font-serif text-2xl font-bold">Welcome back</h1>
      <p className="mt-1 text-sm text-zinc-600">Log in with your email or username.</p>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="identifier" className="text-sm font-medium">Email or username</label>
          <input
            id="identifier"
            name="identifier"
            autoComplete="username"
            required
            value={form.identifier}
            onChange={update("identifier")}
            className={inputClass}
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <Link to="/forgot-password" className="text-sm text-brand-700 hover:underline">Forgot password?</Link>
          </div>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={update("password")}
            className={inputClass}
          />
        </div>
        <Button type="submit" loading={submitting} disabled={!form.identifier || !form.password} className="w-full">
          Log in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-600">
        New here?{" "}
        <Link to="/register" className="font-medium text-brand-700 hover:underline">Create an account</Link>
      </p>
    </>
  );
}