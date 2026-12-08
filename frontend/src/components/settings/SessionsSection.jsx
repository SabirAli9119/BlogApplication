import {
  Monitor,
  Smartphone,
  ShieldAlert,
  Globe,
  Clock3,
  LogOut,
} from "lucide-react";

import {
  useRevokeOthers,
  useRevokeSession,
  useSessions,
} from "@/queries/security";
import { timeAgo } from "@/lib/format";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import SettingsSection from "./SettingsSection";
import { cx } from "@/lib/utils";

/* ------------------------------- Device icon ------------------------------ */

function iconForDevice(device = "") {
  if (/iphone|android|phone|mobile/i.test(device)) return Smartphone;
  return Monitor;
}

/* ------------------------------ Session row ------------------------------- */

function SessionRow({ session, busy, onRevoke }) {
  const Icon = iconForDevice(session.device);

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          aria-hidden="true"
          className={cx(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            session.current
              ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
              : "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400"
          )}
        >
          <Icon className="size-4" />
        </span>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-stone-900 dark:text-stone-50">
              {session.device || "Unknown device"}
            </p>

            {session.current && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                This device
              </span>
            )}
          </div>

          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-stone-500 dark:text-stone-400">
            {session.place && (
              <span className="inline-flex items-center gap-1">
                <Globe className="size-3 shrink-0" aria-hidden="true" />
                {session.place}
              </span>
            )}
            {session.place && session.ip && (
              <span aria-hidden="true" className="text-stone-300 dark:text-stone-600">
                ·
              </span>
            )}
            {session.ip && <span className="font-mono tabular-nums">{session.ip}</span>}
            {(session.place || session.ip) && session.lastActiveAt && (
              <span aria-hidden="true" className="text-stone-300 dark:text-stone-600">
                ·
              </span>
            )}
            {session.lastActiveAt && (
              <span className="inline-flex items-center gap-1">
                <Clock3 className="size-3 shrink-0" aria-hidden="true" />
                <time dateTime={session.lastActiveAt}>
                  active {timeAgo(session.lastActiveAt)}
                </time>
              </span>
            )}
          </p>
        </div>
      </div>

      {!session.current && (
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => onRevoke(session)}
          className="shrink-0"
        >
          <span className="inline-flex items-center gap-1.5">
            <LogOut className="size-3.5" aria-hidden="true" />
            Sign out
          </span>
        </Button>
      )}
    </li>
  );
}

/* ------------------------------ Sessions ------------------------------- */

export default function SessionsSection() {
  const sessions = useSessions();
  const revoke = useRevokeSession();
  const revokeOthers = useRevokeOthers();

  const items = sessions.data ?? [];
  const others = items.filter((session) => !session.current);

  const onRevokeOthers = () => {
    if (
      window.confirm(
        "Sign out of every other device? You will stay signed in here."
      )
    ) {
      revokeOthers.mutate();
    }
  };

  const onRevoke = (session) => {
    if (
      window.confirm(
        `Sign out "${session.device || "this device"}"? They'll need to sign in again.`
      )
    ) {
      revoke.mutate(session.id);
    }
  };

  return (
    <SettingsSection
      title="Where you're signed in"
      description="If you see a device you don't recognise, sign it out and change your password."
    >
      {/* Loading */}
      {sessions.isLoading && (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1].map((i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Skeleton className="size-9 shrink-0 rounded-lg" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
              <Skeleton className="h-7 w-20 rounded-md" />
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {sessions.isError && (
        <Alert tone="error">
          <span className="flex flex-wrap items-center gap-2">
            {sessions.error.message}
            <button
              type="button"
              onClick={() => sessions.refetch()}
              className={cx(
                "rounded-md px-2 py-0.5 font-medium text-emerald-700",
                "underline decoration-emerald-700/30 underline-offset-2",
                "transition-colors hover:bg-emerald-50 hover:decoration-emerald-700",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "dark:text-emerald-400 dark:decoration-emerald-400/30",
                "dark:hover:bg-emerald-500/10 dark:hover:decoration-emerald-400",
                "dark:focus-visible:ring-offset-stone-900",
                "motion-reduce:transition-none"
              )}
            >
              Try again
            </button>
          </span>
        </Alert>
      )}

      {/* Empty */}
      {sessions.isSuccess && items.length === 0 && (
        <div className="flex flex-col items-center gap-1.5 py-6 text-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400">
            <Monitor className="size-5" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-stone-700 dark:text-stone-200">
            No active sessions
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Devices you sign in on will appear here.
          </p>
        </div>
      )}

      {/* List */}
      {items.length > 0 && (
        <ul className="divide-y divide-stone-100 dark:divide-stone-800">
          {items.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              busy={revoke.isPending}
              onRevoke={onRevoke}
            />
          ))}
        </ul>
      )}

      {/* Revoke all */}
      {others.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 dark:border-stone-800">
          <p className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
            <ShieldAlert
              className="size-3.5 shrink-0 text-amber-500 dark:text-amber-400"
              aria-hidden="true"
            />
            {others.length} other {others.length === 1 ? "device" : "devices"} signed in
          </p>

          <Button
            variant="secondary"
            onClick={onRevokeOthers}
            loading={revokeOthers.isPending}
          >
            Sign out of all other devices
          </Button>
        </div>
      )}
    </SettingsSection>
  );
}