import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import Button from "@/components/ui/Button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { APP_NAME } from "@/config/app";
import { cx } from "@/lib/utils";

// Development helper: proves the browser can reach the API and its database
function ApiStatus() {
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ["health"],
    queryFn: () => api.get("/health"),
    retry: false,
    refetchInterval: 30_000,
  });

  const ok = Boolean(data?.success);
  let text = "Checking the API…";
  if (!isLoading) {
    text = ok
      ? `API connected · database ${data.database} · up ${data.uptime}s`
      : error?.message || "The API is not reachable.";
  }

  return (
    <div className="mt-8 flex flex-wrap items-center gap-3 rounded-xl border bg-zinc-50 px-4 py-3 text-sm">
      <span
        aria-hidden="true"
        className={cx("size-2.5 rounded-full", isLoading ? "bg-zinc-400" : ok ? "bg-brand-500" : "bg-red-500")}
      />
      <span role="status">{text}</span>
      <button type="button" onClick={() => refetch()} className="ml-auto text-brand-700 underline">
        Check again
      </button>
    </div>
  );
}

export default function Home() {
  useDocumentTitle();
  return (
    <>
      <section className="border-b bg-brand-50">
        <div className="mx-auto max-w-7xl px-4 py-20 lg:px-6">
          <h1 className="max-w-2xl font-serif text-5xl font-bold tracking-tight sm:text-6xl">
            Stories worth reading, ideas worth sharing.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-zinc-700">
            {APP_NAME} is a place to write, read and connect with people who care about what you have to say.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button as={Link} to="/write" size="lg">Start writing</Button>
            <Button as={Link} to="/search" variant="secondary" size="lg">Explore stories</Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 lg:px-6">
        <p className="text-zinc-600">
          The real homepage (trending, featured, categories) arrives in Phase F3.
        </p>
        {import.meta.env.DEV && <ApiStatus />}
      </section>
    </>
  );
}