import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ME_KEY } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import ResendVerification from "@/components/auth/ResendVerification";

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

  // if this person is logged in, refresh their profile so it shows as verified
  useEffect(() => {
    if (isSuccess) queryClient.invalidateQueries({ queryKey: ME_KEY });
  }, [isSuccess, queryClient]);

  if (!token) {
    return (
      <>
        <h1 className="font-serif text-2xl font-bold">This link isn't complete</h1>
        <Alert tone="error" className="mt-4">
          The verification link is missing its token. Open the link from your email again, or ask for a new one.
        </Alert>
        <ResendVerification />
      </>
    );
  }

  if (isLoading) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-8 text-brand-600">
        <Spinner className="size-8" />
        <p className="text-sm text-zinc-600">Verifying your email…</p>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <>
        <h1 className="font-serif text-2xl font-bold">Email verified</h1>
        <Alert tone="success" className="mt-4">
          {data?.message || "Thanks! Your email address is confirmed."}
        </Alert>
        <Button as={Link} to={user ? "/dashboard" : "/login"} className="mt-6 w-full">
          {user ? "Go to your dashboard" : "Log in"}
        </Button>
      </>
    );
  }

  return (
    <>
      <h1 className="font-serif text-2xl font-bold">We couldn't verify your email</h1>
      {isError && (
        <Alert tone="error" className="mt-4">
          {error.message}
        </Alert>
      )}
      <p className="mt-3 text-sm text-zinc-600">
        If you've already used this link, your email may already be verified. Try{" "}
        <Link to="/login" className="font-medium text-brand-700 hover:underline">
          logging in
        </Link>
        . Otherwise, ask for a fresh link:
      </p>
      <ResendVerification />
    </>
  );
}