import { useState } from "react";
import { Link } from "react-router-dom";
import { REPORT_ACTIONS, REPORT_RESOLUTIONS, REPORT_STATUSES, REPORT_TARGETS } from "@/config/admin";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useListFilters } from "@/hooks/useListFilters";
import { useAdminAccess, useAdminAction, useAdminList } from "@/queries/admin";
import { TD, TH, appealPending, normalizeReport, reportTarget, statusTone } from "@/lib/admin";
import { humanize } from "@/lib/dashboard";
import { timeAgo } from "@/lib/format";
import { displayName } from "@/lib/user";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import SelectField from "@/components/forms/SelectField";
import TextField from "@/components/forms/TextField";
import { SelectFilter } from "@/components/admin/Filters";
import ReasonDialog from "@/components/admin/ReasonDialog";
import TableShell from "@/components/admin/TableShell";

const toOptions = (values) => values.map((value) => ({ value, label: humanize(value) }));

function Summary({ report }) {
  const target = reportTarget(report);
  return (
    <div className="space-y-2 rounded-lg bg-zinc-50 p-3 text-sm dark:bg-zinc-800/60">
      <p className="break-words">
        <span className="text-zinc-500 dark:text-zinc-400">About:</span>{" "}
        {target.to ? (
          <Link
            to={target.to}
            className="font-medium text-brand-700 hover:underline dark:text-brand-400"
          >
            {target.label}
          </Link>
        ) : (
          <strong>{target.label}</strong>
        )}
      </p>
      <p>
        <span className="text-zinc-500 dark:text-zinc-400">Reason:</span>{" "}
        {humanize(report.reason)}
      </p>
      {report.details && (
        <p className="whitespace-pre-wrap break-words leading-relaxed">
          <span className="text-zinc-500 dark:text-zinc-400">Details:</span>{" "}
          {report.details}
        </p>
      )}
      {report.appeal && (
        <p className="whitespace-pre-wrap break-words border-t pt-2 leading-relaxed">
          <span className="text-zinc-500 dark:text-zinc-400">
            Appeal ({humanize(report.appeal.status)}):
          </span>{" "}
          {report.appeal.message}
        </p>
      )}
    </div>
  );
}

export default function AdminReports() {
  useDocumentTitle("Reports · Admin");
  const filters = useListFilters();
  const { can } = useAdminAccess();
  const act = useAdminAction();

  const status = filters.get("status");
  const targetType = filters.get("targetType");
  const list = useAdminList(
    "reports",
    "/admin/reports",
    { status, targetType, page: filters.page, limit: 15 },
    normalizeReport,
    "reports"
  );
  const items = list.data?.items ?? [];
  const meta = list.data?.meta;

  const [dialog, setDialog] = useState(null); // { type: "resolve" | "appeal", report }
  const [resolution, setResolution] = useState({
    status: REPORT_RESOLUTIONS[0],
    action: "",
    until: "",
  });
  const [decision, setDecision] = useState("approved");

  const run = (method, path, body, success) =>
    act.mutateAsync({ method, path, body, success });

  const DIALOGS = {
    resolve: ({ report }) => ({
      title: "Review this report",
      confirmLabel: "Save decision",
      reasonLabel: "Note",
      reasonHint: "Recorded with the decision, and visible in the audit log.",
      fields: (
        <div className="space-y-4">
          <Summary report={report} />
          <SelectField
            label="Decision"
            placeholder="Choose…"
            value={resolution.status}
            onChange={(e) =>
              setResolution((current) => ({ ...current, status: e.target.value }))
            }
            options={toOptions(REPORT_RESOLUTIONS)}
          />
          <SelectField
            label="Action (optional)"
            placeholder="No action"
            value={resolution.action}
            onChange={(e) =>
              setResolution((current) => ({ ...current, action: e.target.value }))
            }
            options={toOptions(REPORT_ACTIONS)}
          />
          {/suspend/i.test(resolution.action) && (
            <TextField
              label="Suspended until (optional)"
              type="datetime-local"
              value={resolution.until}
              onChange={(e) =>
                setResolution((current) => ({ ...current, until: e.target.value }))
              }
            />
          )}
        </div>
      ),
      send: (reason) =>
        run(
          "patch",
          `/admin/reports/${report.id}`,
          {
            status: resolution.status,
            ...(resolution.action ? { action: resolution.action } : {}),
            ...(/suspend/i.test(resolution.action) && resolution.until
              ? { until: new Date(resolution.until).toISOString() }
              : {}),
            note: reason,
            reason,
          },
          "Decision saved"
        ),
    }),
    appeal: ({ report }) => ({
      title: "Decide this appeal",
      confirmLabel: "Send decision",
      reasonLabel: "Response to the person",
      reasonHint: "They will be told your decision and this response.",
      fields: (
        <div className="space-y-4">
          <Summary report={report} />
          <SelectField
            label="Decision"
            placeholder="Choose…"
            value={decision}
            onChange={(e) => setDecision(e.target.value)}
            options={[
              { value: "approved", label: "Approve the appeal (reverse the decision)" },
              { value: "rejected", label: "Reject the appeal" },
            ]}
          />
        </div>
      ),
      send: (reason) =>
        run(
          "patch",
          `/admin/reports/${report.id}/appeal`,
          { decision, response: reason, reason },
          "Appeal decided"
        ),
    }),
  };
  const current = dialog ? DIALOGS[dialog.type](dialog) : null;

  return (
    <div className="min-w-0">
      <header>
        <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
          Reports & appeals
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          What people flagged, and what's waiting on a moderator. Every decision
          is recorded with your note.
        </p>
      </header>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <SelectFilter
          label="Status"
          value={status}
          options={toOptions(REPORT_STATUSES)}
          onChange={(value) => filters.set({ status: value })}
        />
        <SelectFilter
          label="About"
          value={targetType}
          options={toOptions(REPORT_TARGETS)}
          onChange={(value) => filters.set({ targetType: value })}
        />
      </div>

      <div
        className={cx(
          "mt-4 transition-opacity",
          list.isPlaceholderData && "opacity-60"
        )}
      >
        {list.isLoading && <Skeleton className="h-64 w-full rounded-2xl" />}
        {list.isError && (
          <Alert tone="error">
            {list.error.message}{" "}
            <button
              type="button"
              onClick={() => list.refetch()}
              className="font-medium underline"
            >
              Try again
            </button>
          </Alert>
        )}
        {list.isSuccess && items.length === 0 && (
          <EmptyState
            title="No reports"
            message="Nothing matches these filters."
          />
        )}
        {items.length > 0 && (
          <TableShell caption="Reports">
            <thead className="hidden border-b bg-zinc-50 md:table-header-group">
              <tr>
                <th scope="col" className={TH}>About</th>
                <th scope="col" className={TH}>Reason</th>
                <th scope="col" className={TH}>Reported by</th>
                <th scope="col" className={TH}>Status</th>
                <th scope="col" className={TH}>When</th>
                <th scope="col" className={TH}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((report) => {
                const target = reportTarget(report);
                return (
                  <tr
                    key={report.id}
                    className="block border-b px-4 py-4 last:border-b-0 md:table-row md:p-0"
                  >
                    {/* About + reason, the primary context */}
                    <td className={cx(TD, "md:table-cell")}>
                      <span className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                        {humanize(report.targetType)}
                      </span>
                      <span className="mt-0.5 block break-words font-medium text-zinc-900 dark:text-zinc-100">
                        {target.to ? (
                          <Link to={target.to} className="hover:underline">
                            {target.label}
                          </Link>
                        ) : (
                          target.label
                        )}
                      </span>
                    </td>

                    <td className={cx(TD, "flex items-start justify-between gap-3 md:table-cell")}>
                      <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                        Reason
                      </span>
                      <span className="break-words text-right md:text-left">
                        {humanize(report.reason)}
                      </span>
                    </td>

                    <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                      <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                        Reported by
                      </span>
                      <span className="truncate text-right md:text-left">
                        {report.reporter.username
                          ? displayName(report.reporter)
                          : "—"}
                      </span>
                    </td>

                    <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                      <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                        Status
                      </span>
                      <div className="flex flex-wrap justify-end gap-1 md:justify-start">
                        <Badge tone={statusTone(report.status)}>
                          {humanize(report.status)}
                        </Badge>
                        {report.appeal && (
                          <Badge tone={appealPending(report) ? "amber" : "neutral"}>
                            Appeal
                          </Badge>
                        )}
                      </div>
                    </td>

                    <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                      <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                        When
                      </span>
                      <span className="text-right md:text-left">
                        {timeAgo(report.createdAt)}
                      </span>
                    </td>

                    <td className={cx(TD, "md:table-cell")}>
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row md:mt-0 md:justify-end">
                        {can("reports:resolve") && (
                          <Button
                            variant="secondary"
                            size="sm"
                            className="w-full sm:w-auto"
                            onClick={() => {
                              setResolution({
                                status: REPORT_RESOLUTIONS[0],
                                action: "",
                                until: "",
                              });
                              setDialog({ type: "resolve", report });
                            }}
                          >
                            Review
                          </Button>
                        )}
                        {can("reports:resolve") && appealPending(report) && (
                          <Button
                            size="sm"
                            className="w-full sm:w-auto"
                            onClick={() => {
                              setDecision("approved");
                              setDialog({ type: "appeal", report });
                            }}
                          >
                            Decide appeal
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableShell>
        )}
      </div>

      {meta && (
        <Pagination
          className="mt-6"
          page={meta.page}
          totalPages={meta.totalPages}
          onChange={(page) => filters.set({ page })}
        />
      )}

      <ReasonDialog
        open={Boolean(current)}
        title={current?.title}
        confirmLabel={current?.confirmLabel}
        reasonLabel={current?.reasonLabel}
        reasonHint={current?.reasonHint}
        onConfirm={current ? ({ reason }) => current.send(reason) : undefined}
        onClose={() => setDialog(null)}
      >
        {current?.fields}
      </ReasonDialog>
    </div>
  );
}