import { Link } from "react-router-dom";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useListFilters } from "@/hooks/useListFilters";
import { useAdminAccess, useAdminData, useAdminList } from "@/queries/admin";
import { TD, TH, normalizeActivityLog, normalizeAdminLogin } from "@/lib/admin";
import { extractTotals, humanize, prioritize } from "@/lib/dashboard";
import { timeAgo } from "@/lib/format";
import { displayName } from "@/lib/user";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import StatCard from "@/components/dashboard/StatCard";
import { DateFilter, SearchForm, SelectFilter } from "@/components/admin/Filters";
import TableShell from "@/components/admin/TableShell";

const RESULTS = [
  { value: "success", label: "Success" },
  { value: "failure", label: "Failure" },
];

function Person({ person }) {
  if (!person?.username && !person?.firstName) {
    return <span className="text-zinc-400">—</span>;
  }
  return (
    <span className="block min-w-0">
      <span className="block truncate font-medium text-zinc-900 dark:text-zinc-100">
        {displayName(person)}
      </span>
      {person.username && (
        <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
          @{person.username}
        </span>
      )}
    </span>
  );
}

function Results({ list, children, empty }) {
  const items = list.data?.items ?? [];
  return (
    <div
      className={cx(
        "mt-4 transition-opacity",
        list.isPlaceholderData && "opacity-60"
      )}
    >
      {list.isLoading && <Skeleton className="h-64 w-full rounded-2xl" />}
      {list.isError && <Alert tone="error">{list.error.message}</Alert>}
      {list.isSuccess && items.length === 0 && <EmptyState title={empty} />}
      {items.length > 0 && children(items)}
    </div>
  );
}

function ActivityTab({ filters }) {
  const user = filters.get("user");
  const event = filters.get("event");
  const result = filters.get("result");
  const from = filters.get("from");
  const to = filters.get("to");

  const summary = useAdminData("activity-summary", "/admin/activity-logs/summary", { range: "30d" });
  const list = useAdminList(
    "activity",
    "/admin/activity-logs",
    { user, event, result, from, to, page: filters.page, limit: 20 },
    normalizeActivityLog,
    "logs",
    "activity"
  );
  const totals = prioritize(extractTotals(summary.data));
  const meta = list.data?.meta;

  return (
    <>
      {totals.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {totals.slice(0, 4).map((entry) => (
            <StatCard key={entry.key} label={entry.label} value={entry.value} />
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <SearchForm
          key={`u-${user}`}
          initial={user}
          label="Person"
          placeholder="Username or id"
          onSubmit={(value) => filters.set({ user: value })}
        />
        <SearchForm
          key={`e-${event}`}
          initial={event}
          label="Event"
          placeholder="e.g. login"
          onSubmit={(value) => filters.set({ event: value })}
        />
        <SelectFilter
          label="Result"
          value={result}
          options={RESULTS}
          onChange={(value) => filters.set({ result: value })}
        />
        <DateFilter label="From" value={from} onChange={(value) => filters.set({ from: value })} />
        <DateFilter label="To" value={to} onChange={(value) => filters.set({ to: value })} />
      </div>

      <Results list={list} empty="No activity found">
        {(items) => (
          <TableShell caption="Activity log">
            {/* Mobile: stacked cards for readability */}
            <thead className="hidden border-b bg-zinc-50 md:table-header-group">
              <tr>
                <th scope="col" className={TH}>Person</th>
                <th scope="col" className={TH}>Event</th>
                <th scope="col" className={TH}>Result</th>
                <th scope="col" className={TH}>Network address</th>
                <th scope="col" className={TH}>When</th>
              </tr>
            </thead>
            <tbody>
              {items.map((entry, index) => (
                <tr
                  key={entry.id ?? index}
                  className="block border-b px-4 py-3 last:border-b-0 md:table-row md:p-0"
                >
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Person
                    </span>
                    <Person person={entry.user} />
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Event
                    </span>
                    <span className="text-right md:text-left">
                      {humanize(entry.event.replace(/[._:]/g, " "))}
                    </span>
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Result
                    </span>
                    <Badge tone={entry.success ? "green" : "red"}>
                      {entry.success ? "Success" : "Failure"}
                    </Badge>
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Network address
                    </span>
                    <span className="truncate text-right md:text-left">{entry.ip || "—"}</span>
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      When
                    </span>
                    <span className="text-right md:text-left">{timeAgo(entry.createdAt)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </Results>

      {meta && (
        <Pagination
          className="mt-6"
          page={meta.page}
          totalPages={meta.totalPages}
          onChange={(page) => filters.set({ page })}
        />
      )}
    </>
  );
}

function LoginsTab({ filters }) {
  const user = filters.get("user");
  const success = filters.get("success");
  const suspicious = filters.get("suspicious") === "true";
  const from = filters.get("from");
  const to = filters.get("to");

  const list = useAdminList(
    "logins",
    "/admin/login-history",
    {
      user,
      success,
      suspicious: suspicious || undefined,
      from,
      to,
      page: filters.page,
      limit: 20,
    },
    normalizeAdminLogin,
    "logins",
    "history"
  );
  const meta = list.data?.meta;

  return (
    <>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <SearchForm
          key={`u-${user}`}
          initial={user}
          label="Person"
          placeholder="Username or id"
          onSubmit={(value) => filters.set({ user: value })}
        />
        <SelectFilter
          label="Outcome"
          value={success}
          options={[
            { value: "true", label: "Signed in" },
            { value: "false", label: "Failed" },
          ]}
          onChange={(value) => filters.set({ success: value })}
        />
        <DateFilter label="From" value={from} onChange={(value) => filters.set({ from: value })} />
        <DateFilter label="To" value={to} onChange={(value) => filters.set({ to: value })} />
        <label className="flex items-center gap-2 pb-2.5 text-sm">
          <input
            type="checkbox"
            checked={suspicious}
            onChange={(e) => filters.set({ suspicious: e.target.checked })}
            className="size-4 accent-brand-600"
          />
          Suspicious only
        </label>
      </div>

      <Results list={list} empty="No sign-ins found">
        {(items) => (
          <TableShell caption="Login history">
            <thead className="hidden border-b bg-zinc-50 md:table-header-group">
              <tr>
                <th scope="col" className={TH}>Person</th>
                <th scope="col" className={TH}>Outcome</th>
                <th scope="col" className={TH}>Device</th>
                <th scope="col" className={TH}>Place</th>
                <th scope="col" className={TH}>When</th>
              </tr>
            </thead>
            <tbody>
              {items.map((login, index) => (
                <tr
                  key={login.id ?? index}
                  className="block border-b px-4 py-3 last:border-b-0 md:table-row md:p-0"
                >
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Person
                    </span>
                    <Person person={login.user} />
                  </td>
                  <td className={cx(TD, "flex flex-col items-end gap-1 md:table-cell md:items-start")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Outcome
                    </span>
                    <div className="flex flex-wrap justify-end gap-1 md:justify-start">
                      <Badge tone={login.success ? "green" : "red"}>
                        {login.success ? "Signed in" : "Failed"}
                      </Badge>
                      {login.suspicious && <Badge tone="amber">Suspicious</Badge>}
                    </div>
                    {!login.success && login.reason && (
                      <span className="mt-1 block text-right text-xs text-zinc-500 md:text-left">
                        {login.reason}
                      </span>
                    )}
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Device
                    </span>
                    <span className="truncate text-right md:text-left">{login.device || "—"}</span>
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Place
                    </span>
                    <span className="truncate text-right md:text-left">
                      {[login.place, login.ip].filter(Boolean).join(" · ") || "—"}
                    </span>
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      When
                    </span>
                    <span className="text-right md:text-left">{timeAgo(login.createdAt)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </Results>

      {meta && (
        <Pagination
          className="mt-6"
          page={meta.page}
          totalPages={meta.totalPages}
          onChange={(page) => filters.set({ page })}
        />
      )}
    </>
  );
}

export default function AdminActivity() {
  useDocumentTitle("Activity · Admin");
  const filters = useListFilters();
  const { can } = useAdminAccess();
  const tab = filters.get("tab") === "logins" ? "logins" : "activity";

  const tabs = [
    ["activity", "Activity log", "/admin/activity"],
    ["logins", "Login history", "/admin/activity?tab=logins"],
  ];

  return (
    <div className="min-w-0">
      <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
        Activity & logins
      </h1>

      {!can("logs:view") && (
        <Alert tone="info" className="mt-4">
          You don't have permission to see logs.
        </Alert>
      )}

      <nav
        aria-label="Log type"
        className="mt-4 flex flex-wrap gap-2"
      >
        {tabs.map(([value, label, to]) => (
          <Link
            key={value}
            to={to}
            aria-current={tab === value ? "true" : undefined}
            className={cx(
              "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2",
              tab === value
                ? "border-brand-600 bg-brand-600 text-white"
                : "bg-white text-zinc-700 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tab === "activity" ? (
        <ActivityTab filters={filters} />
      ) : (
        <LoginsTab filters={filters} />
      )}
    </div>
  );
}