import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { isEmail } from "@/lib/forms";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/forms/TextField";

export default function ResendVerification({ defaultEmail = "" }) {
  const [email, setEmail] = useState(defaultEmail);
  const [status, setStatus] = useState({ loading: false, message: null, error: null });
  const [cooldown, setCooldown] = useState(0);

  // count down one second at a time
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const send = async (event) => {
    event.preventDefault();
    if (!isEmail(email)) {
      setStatus({ loading: false, message: null, error: "Enter a valid email address." });
      return;
    }
    setStatus({ loading: true, message: null, error: null });
    try {
      const response = await api.post("/auth/resend-verification", { email: email.trim() });
      setStatus({
        loading: false,
        message: response?.message || "If that address still needs verifying, a new email is on its way.",
        error: null,
      });
      setCooldown(60);
    } catch (err) {
      setStatus({
        loading: false,
        message: null,
        error: err instanceof ApiError ? err.message : "Something went wrong. Please try again.",
      });
    }
  };

  return (
    <form onSubmit={send} noValidate className="mt-4 space-y-3 rounded-xl border bg-zinc-50 p-4">
      <p className="text-sm font-medium">Didn't get the verification email?</p>
      <TextField
        label="Email address"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      {status.message && <Alert tone="success">{status.message}</Alert>}
      {status.error && <Alert tone="error">{status.error}</Alert>}
      <Button type="submit" size="sm" variant="secondary" loading={status.loading} disabled={cooldown > 0}>
        {cooldown > 0 ? `Send again in ${cooldown}s` : "Send a new link"}
      </Button>
    </form>
  );
}