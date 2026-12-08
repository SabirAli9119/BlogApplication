import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, MailCheck, ArrowRight } from "lucide-react";

import { api } from "@/lib/api";
import { ME_KEY } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import ResendVerification from "@/components/auth/ResendVerification";
import { cx } from "@/lib/utils";

export default function VerifyEmail() {
  useDocumentTitle("Verify your email");

  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { isLoading, isSuccess, isError, error, data } = useQuery({
    queryKey: ["verify-email", token],
    queryFn: () => api.post("/auth/verify-email", { token }),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
  });

  // If the user is logged in, refresh their profile so it shows as verified.
  useEffect(() => {
    if (isSuccess) queryClient.invalidateQueries({ queryKey: ME_KEY });
  }, [isSuccess, queryClient]);

  /* --------------------------- Missing token --------------------------- */

  if (!token) {
    return (
      <div className="mx-auto max-w-md text-center">
        <span
          className={cx(
            "mx-auto flex size-14 items-center justify-center rounded-full",
            "bg-rose-50 text-rose-600",
            "dark:bg-rose-500/10 dark:text-rose-400"
          )}
        >
          <AlertTriangle className="size-7" aria-hidden="true" />
        </span>

        <h1 className="mt-4 font-serif text-2xl font-bold text-stone-900 dark:text-stone-50">
          This link isn&apos;t complete
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          The verification link is missing its token. Open the link from your
          email again, or ask for a new one.
        </p>

        <div className="mt-6 text-left">
          <ResendVerification />
        </div>
      </div>
    );
  }

  /* ----------------------------- Verifying ----------------------------- */

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-3 py-10"
      >
        <span
          className={cx(
            "flex size-14 items-center justify-center rounded-full",
            "bg-emerald-50 text-emerald-600",
            "dark:bg-emerald-500/10 dark:text-emerald-400"
          )}
        >
          <Spinner className="size-7" />
        </span>

        <p className="text-sm font-medium text-stone-600 dark:text-stone-400">
          Verifying your email…
        </p>
      </div>
    );
  }

  /* ------------------------------ Success ------------------------------ */

  if (isSuccess) {
    return (
      <div className="mx-auto max-w-md text-center">
        <span
          className={cx(
            "mx-auto flex size-14 items-center justify-center rounded-full",
            "bg-emerald-50 text-emerald-600",
            "dark:bg-emerald-500/10 dark:text-emerald-400"
          )}
        >
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>

        <h1 className="mt-4 font-serif text-2xl font-bold text-stone-900 dark:text-stone-50">
          Email verified
        </h1>

        <div className="mt-4">
          <Alert tone="success">
            <span className="inline-flex items-start gap-2 text-left">
              <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                {data?.message || "Thanks! Your email address is confirmed."}
              </span>
            </span>
          </Alert>
        </div>

        <Button
          as={Link}
          to={user ? "/dashboard" : "/login"}
          className="mt-6 w-full justify-center"
        >
          {user ? "Go to your dashboard" : "Log in"}
          <ArrowRight className="ml-2 size-4" aria-hidden="true" />
        </Button>
      </div>
    );
  }

  /* ------------------------------- Error ------------------------------- */

  return (
    <div className="mx-auto max-w-md text-center">
      <span
        className={cx(
          "mx-auto flex size-14 items-center justify-center rounded-full",
          "bg-rose-50 text-rose-600",
          "dark:bg-rose-500/10 dark:text-rose-400"
        )}
      >
        <AlertTriangle className="size-7" aria-hidden="true" />
      </span>

      <h1 className="mt-4 font-serif text-2xl font-bold text-stone-900 dark:text-stone-50">
        We couldn&apos;t verify your email
      </h1>

      {isError && (
        <div className="mt-4 text-left">
          <Alert tone="error">{error.message}</Alert>
        </div>
      )}

      <p className="mt-4 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
        If you&apos;ve already used this link, your email may already be
        verified. Try{" "}
        <Link
          to="/login"
          className={cx(
            "rounded-sm font-medium text-emerald-700",
            "underline-offset-2 transition-colors hover:underline",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
            "dark:text-emerald-400 dark:focus-visible:ring-offset-stone-900",
            "motion-reduce:transition-none"
          )}
        >
          logging in
        </Link>
        . Otherwise, ask for a fresh link:
      </p>

      <div className="mt-5 text-left">
        <ResendVerification />
      </div>
    </div>
  );
}