import { useState } from "react";
import { ShieldCheck, ShieldAlert, ShieldX, MapPin, Monitor } from "lucide-react";

import { useLoginHistory, useMarkNotMe } from "@/queries/security";
import { timeAgo } from "@/lib/format";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import Switch from "@/components/ui/Switch";
import SettingsSection from "./SettingsSection";

/* ------------------------------ Status badge ------------------------------ */

function StatusBadge({ login }) {
  if (login.suspicious) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
        <ShieldAlert className="size-3" aria-hidden="true" />
        Suspicious
      </span>
    );
  }

  if (!login.success) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
        <ShieldX className="size-3" aria-hidden="true" />
        Failed
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
      <ShieldCheck className="size-3" aria-hidden="true" />
      Signed in
    </span>
  );
}

/* ------------------------------ Login history ----------------------------- */

export default function LoginHistorySection() {
  const [page, setPage] = useState(1);
  const [suspiciousOnly, setSuspiciousOnly] = useState(false);

  const history = useLoginHistory(page, suspiciousOnly);
  const notMe = useMarkNotMe();

  const items = history.data?.items ?? [];
  const meta = history.data?.meta;

  const onNotMe = (login) => {
    if (
      window.confirm(
        "Tell us this sign-in wasn't you? We'll flag it for review."
      )
    ) {
      notMe.mutate(login.id);
    }
  };

  return (
    <SettingsSection
      title="Recent sign-ins"
      description="Successful and failed attempts to sign in to your account."
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <Switch
          label="Only show suspicious sign-ins"
          checked={suspiciousOnly}
          onChange={(next) => {
            setSuspiciousOnly(next);
            setPage(1);
          }}
        />

        {items.length > 0 && (
          <span className="text-xs font-medium tabular-nums text-stone-500 dark:text-stone-400">
            {items.length} {items.length === 1 ? "result" : "results"}
          </span>
        )}
      </div>

      <div
        className={cx(
          "transition-opacity duration-150 motion-reduce:transition-none",
          history.isPlaceholderData && "opacity-60"
        )}
        aria-busy={history.isLoading || history.isPlaceholderData}
      >
        {/* Loading */}
        {history.isLoading && (
          <div className="mt-2 space-y-3" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-7 w-24 rounded-md" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {history.isError && (
          <Alert tone="error">
            <span className="flex flex-wrap items-center gap-2">
              {history.error.message}
              <button
                type="button"
                onClick={() => history.refetch()}
                className="rounded-md px-2 py-0.5 font-medium text-emerald-700 underline decoration-emerald-700/30 underline-offset-2 transition-colors hover:bg-emerald-50 hover:decoration-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:text-emerald-400 dark:decoration-emerald-400/30 dark:hover:bg-emerald-500/10 dark:hover:decoration-emerald-400 dark:focus-visible:ring-offset-stone-900"
              >
                Try again
              </button>
            </span>
          </Alert>
        )}

        {/* Empty */}
        {history.isSuccess && items.length === 0 && (
          <div className="flex flex-col items-center gap-1.5 py-6 text-center">
            <span
              className={cx(
                "flex size-10 items-center justify-center rounded-full",
                suspiciousOnly
                  ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
                  : "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400"
              )}
            >
              {suspiciousOnly ? (
                <ShieldCheck className="size-5" aria-hidden="true" />
              ) : (
                <Monitor className="size-5" aria-hidden="true" />
              )}
            </span>
            <p className="text-sm font-medium text-stone-700 dark:text-stone-200">
              {suspiciousOnly ? "Nothing suspicious" : "No sign-ins yet"}
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {suspiciousOnly
                ? "All recent sign-ins look normal."
                : "Sign-in attempts will show up here."}
            </p>
          </div>
        )}

        {/* List */}
        {items.length > 0 && (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {items.map((login) => (
              <li
                key={login.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="flex items-center gap-1.5 text-sm font-medium text-stone-900 dark:text-stone-50">
                      <Monitor
                        className="size-3.5 shrink-0 text-stone-400 dark:text-stone-500"
                        aria-hidden="true"
                      />
                      {login.device}
                    </p>

                    <StatusBadge login={login} />
                  </div>

                  <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-stone-500 dark:text-stone-400">
                    {login.place && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3 shrink-0" aria-hidden="true" />
                        {login.place}
                      </span>
                    )}
                    {login.place && login.ip && (
                      <span aria-hidden="true" className="text-stone-300 dark:text-stone-600">
                        ·
                      </span>
                    )}
                    {login.ip && <span className="font-mono tabular-nums">{login.ip}</span>}
                    {(login.place || login.ip) && (
                      <span aria-hidden="true" className="text-stone-300 dark:text-stone-600">
                        ·
                      </span>
                    )}
                    <time
                      dateTime={login.createdAt}
                      className="tabular-nums"
                    >
                      {timeAgo(login.createdAt)}
                    </time>
                    {!login.success && login.reason && (
                      <>
                        <span aria-hidden="true" className="text-stone-300 dark:text-stone-600">
                          ·
                        </span>
                        <span className="text-rose-600 dark:text-rose-400">
                          {login.reason}
                        </span>
                      </>
                    )}
                  </p>
                </div>

                {login.success && !login.suspicious && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={notMe.isPending}
                    onClick={() => onNotMe(login)}
                    className={cx(
                      "shrink-0 text-stone-600 hover:bg-stone-100 hover:text-stone-900",
                      "dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
                    )}
                  >
                    This wasn't me
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {meta && meta.totalPages > 1 && (
        <Pagination
          className="mt-4"
          page={meta.page}
          totalPages={meta.totalPages}
          onChange={setPage}
        />
      )}
    </SettingsSection>
  );
}