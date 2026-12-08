import { useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";

import { useSecurityActivity } from "@/queries/security";
import { humanize } from "@/lib/dashboard";
import { timeAgo } from "@/lib/format";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import SettingsSection from "./SettingsSection";

export default function ActivitySection() {
  const [page, setPage] = useState(1);
  const activity = useSecurityActivity(page);
  const items = activity.data?.items ?? [];
  const meta = activity.data?.meta;

  return (
    <SettingsSection
      title="Account activity"
      description="Important things that happened on your account, such as password changes."
    >
      <div
        className={cx(
          "transition-opacity duration-150 motion-reduce:transition-none",
          activity.isPlaceholderData && "opacity-60"
        )}
        aria-busy={activity.isLoading || activity.isPlaceholderData}
      >
        {/* Loading */}
        {activity.isLoading && (
          <div className="space-y-3" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {activity.isError && (
          <Alert tone="error">{activity.error.message}</Alert>
        )}

        {/* Empty */}
        {activity.isSuccess && items.length === 0 && (
          <div className="flex flex-col items-center gap-1.5 py-6 text-center">
            <span className="flex size-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <ShieldAlert className="size-4" aria-hidden="true" />
            </span>
            <p className="text-sm font-medium text-stone-700 dark:text-stone-200">
              No activity yet
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Sign-ins, password changes, and other security events will appear here.
            </p>
          </div>
        )}

        {/* List */}
        {items.length > 0 && (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {items.map((entry, index) => {
              const failed = entry.success === false;
              const label = humanize(entry.event.replace(/[._:]/g, " "));

              return (
                <li
                  key={entry.id ?? index}
                  className="flex items-center justify-between gap-4 py-2.5 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {failed ? (
                      <ShieldAlert
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-rose-500 dark:text-rose-400"
                      />
                    ) : (
                      <CheckCircle2
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-emerald-500 dark:text-emerald-400"
                      />
                    )}

                    <span className="truncate text-stone-700 dark:text-stone-300">
                      {label}
                    </span>

                    {failed && (
                      <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                        Failed
                      </span>
                    )}
                  </span>

                  <time
                    dateTime={entry.createdAt}
                    className="shrink-0 text-xs tabular-nums text-stone-500 dark:text-stone-400"
                  >
                    {timeAgo(entry.createdAt)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Pagination */}
      {meta && (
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