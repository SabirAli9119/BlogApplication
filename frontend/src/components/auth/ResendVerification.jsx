import { useEffect, useId, useState } from "react";
import { MailCheck, Mail, Clock, Send } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { isEmail } from "@/lib/forms";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/forms/TextField";
import { cx } from "@/lib/utils";

export default function ResendVerification({ defaultEmail = "" }) {
  const emailId = useId();
  const [email, setEmail] = useState(defaultEmail);
  const [status, setStatus] = useState({
    loading: false,
    message: null,
    error: null,
  });
  const [cooldown, setCooldown] = useState(0);

  // Tick the cooldown down once per second
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const send = async (event) => {
    event.preventDefault();
    if (!isEmail(email)) {
      setStatus({
        loading: false,
        message: null,
        error: "Enter a valid email address.",
      });
      return;
    }

    setStatus({ loading: true, message: null, error: null });

    try {
      const response = await api.post("/auth/resend-verification", {
        email: email.trim(),
      });
      setStatus({
        loading: false,
        message:
          response?.message ||
          "If that address still needs verifying, a new email is on its way.",
        error: null,
      });
      setCooldown(60);
    } catch (err) {
      setStatus({
        loading: false,
        message: null,
        error:
          err instanceof ApiError
            ? err.message
            : "Something went wrong. Please try again.",
      });
    }
  };

  const isCooldown = cooldown > 0;
  const progress = isCooldown ? Math.round(((60 - cooldown) / 60) * 100) : 0;

  return (
    <form
      onSubmit={send}
      noValidate
      className={cx(
        "mt-5 space-y-4 rounded-xl border p-4 sm:p-5",
        "border-stone-200 bg-stone-50/70 dark:border-stone-800 dark:bg-stone-900/40"
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
          <Mail className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-stone-900 dark:text-stone-50">
            Didn't get the verification email?
          </p>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            We'll send a fresh link to the address below.
          </p>
        </div>
      </div>

      {/* Email field */}
      <TextField
        id={emailId}
        label="Email address"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        disabled={isCooldown}
      />

      {/* Success / error alerts */}
      {status.message && (
        <Alert tone="success">
          <span className="flex items-start gap-2">
            <MailCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>{status.message}</span>
          </span>
        </Alert>
      )}
      {status.error && <Alert tone="error">{status.error}</Alert>}

      {/* Action row */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="submit"
          size="sm"
          variant="secondary"
          loading={status.loading}
          disabled={isCooldown}
          className="w-full sm:w-auto"
        >
          {isCooldown ? (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden="true" />
              Send again in {cooldown}s
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <Send className="size-3.5" aria-hidden="true" />
              Send a new link
            </span>
          )}
        </Button>

        {isCooldown && (
          <span className="text-xs tabular-nums text-stone-500 dark:text-stone-400">
            You can request another in {cooldown}s
          </span>
        )}
      </div>

      {/* Cooldown progress hint */}
      {isCooldown && (
        <div
          className="h-1 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={60}
          aria-valuenow={60 - cooldown}
          aria-label="Cooldown before you can resend"
        >
          <div
            className="h-full rounded-full bg-emerald-500 transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </form>
  );
}