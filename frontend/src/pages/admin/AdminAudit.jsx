import { useState } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useListFilters } from "@/hooks/useListFilters";
import { useAdminList } from "@/queries/admin";
import { TD, TH, normalizeAudit, valueText } from "@/lib/admin";
import { humanize } from "@/lib/dashboard";
import { formatDate, timeAgo } from "@/lib/format";
import { displayName } from "@/lib/user";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import { DateFilter, SearchForm } from "@/components/admin/Filters";
import Modal from "@/components/admin/Modal";
import TableShell from "@/components/admin/TableShell";

function EntryDetails({ entry }) {
  return (
    <div className="space-y-5 text-sm">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Done by
          </dt>
          <dd className="mt-0.5 truncate font-medium">
            {entry.admin.username
              ? `${displayName(entry.admin)} (@${entry.admin.username})`
              : "—"}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            When
          </dt>
          <dd className="mt-0.5 font-medium">
            {entry.createdAt ? new Date(entry.createdAt).toLocaleString() : "—"}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Action
          </dt>
          <dd className="mt-0.5 font-medium">
            {humanize(entry.action.replace(/[._:]/g, " "))}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            About
          </dt>
          <dd className="mt-0.5 break-words font-medium">{entry.target || "—"}</dd>
        </div>
      </dl>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Reason given
        </p>
        <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">
          {entry.reason || "—"}
        </p>
      </div>

      {entry.changes.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            What changed
          </p>
          <div className="mt-1.5 overflow-x-auto rounded-lg border">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-zinc-50">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Field</th>
                  <th scope="col" className="px-3 py-2 font-medium">Before</th>
                  <th scope="col" className="px-3 py-2 font-medium">After</th>
                </tr>
              </thead>
              <tbody>
                {entry.changes.map((change, index) => (
                  <tr key={`${change.field}-${index}`} className="border-b last:border-b-0">
                    <th scope="row" className="px-3 py-2 font-medium">
                      {change.field}
                    </th>
                    <td className="px-3 py-2 break-all text-zinc-600">
                      {valueText(change.before)}
                    </td>
                    <td className="px-3 py-2 break-all">{valueText(change.after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="text-xs leading-relaxed text-zinc-500">
        Audit entries can't be edited or deleted.
      </p>
    </div>
  );
}

export default function AdminAudit() {
  useDocumentTitle("Audit log · Admin");
  const filters = useListFilters();
  const action = filters.get("action");
  const targetType = filters.get("targetType");
  const from = filters.get("from");
  const to = filters.get("to");
  const [open, setOpen] = useState(null);

  const list = useAdminList(
    "audit",
    "/admin/audit-logs",
    { action, targetType, from, to, page: filters.page, limit: 20 },
    normalizeAudit,
    "logs",
    "audit",
    "entries"
  );
  const items = list.data?.items ?? [];
  const meta = list.data?.meta;

  return (
    <div className="min-w-0">
      <header>
        <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
          Audit log
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Everything admins have done, with the reason they gave. Entries are
          permanent.
        </p>
      </header>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <SearchForm
          key={`a-${action}`}
          initial={action}
          label="Action"
          placeholder="e.g. suspend"
          onSubmit={(value) => filters.set({ action: value })}
        />
        <SearchForm
          key={`t-${targetType}`}
          initial={targetType}
          label="About"
          placeholder="e.g. user"
          onSubmit={(value) => filters.set({ targetType: value })}
        />
        <DateFilter label="From" value={from} onChange={(value) => filters.set({ from: value })} />
        <DateFilter label="To" value={to} onChange={(value) => filters.set({ to: value })} />
      </div>

      <div className={cx("mt-4 transition-opacity", list.isPlaceholderData && "opacity-60")}>
        {list.isLoading && <Skeleton className="h-64 w-full rounded-2xl" />}
        {list.isError && <Alert tone="error">{list.error.message}</Alert>}
        {list.isSuccess && items.length === 0 && <EmptyState title="No entries found" />}
        {items.length > 0 && (
          <TableShell caption="Audit log">
            <thead className="hidden border-b bg-zinc-50 md:table-header-group">
              <tr>
                <th scope="col" className={TH}>When</th>
                <th scope="col" className={TH}>Admin</th>
                <th scope="col" className={TH}>Action</th>
                <th scope="col" className={TH}>About</th>
                <th scope="col" className={TH}>Reason</th>
                <th scope="col" className={TH}>
                  <span className="sr-only">Details</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((entry) => (
                <tr
                  key={entry.id}
                  className="block border-b px-4 py-3 last:border-b-0 md:table-row md:p-0"
                >
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      When
                    </span>
                    <span title={formatDate(entry.createdAt)} className="text-right md:text-left">
                      {timeAgo(entry.createdAt)}
                    </span>
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Admin
                    </span>
                    <span className="truncate text-right md:text-left">
                      {entry.admin.username ? `@${entry.admin.username}` : "—"}
                    </span>
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Action
                    </span>
                    <Badge>{humanize(entry.action.replace(/[._:]/g, " "))}</Badge>
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      About
                    </span>
                    <span className="break-words text-right md:text-left">
                      {entry.target || "—"}
                    </span>
                  </td>
                  <td className={cx(TD, "flex items-start justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Reason
                    </span>
                    <span className="line-clamp-2 max-w-xs text-right md:text-left">
                      {entry.reason || "—"}
                    </span>
                  </td>
                  <td className={cx(TD, "md:table-cell")}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setOpen(entry)}
                      className="w-full md:w-auto"
                    >
                      Details
                    </Button>
                  </td>
                </tr>
              ))}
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

      <Modal open={Boolean(open)} title="Audit entry" wide onClose={() => setOpen(null)}>
        {open && <EntryDetails entry={open} />}
      </Modal>
    </div>
  );
}