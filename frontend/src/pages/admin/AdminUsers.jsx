import { Link } from "react-router-dom";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useListFilters } from "@/hooks/useListFilters";
import { useAdminList } from "@/queries/admin";
import { TD, TH, normalizeAdminUser, statusTone } from "@/lib/admin";
import { humanize } from "@/lib/dashboard";
import { formatDate } from "@/lib/format";
import { displayName } from "@/lib/user";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import { SearchForm, SelectFilter } from "@/components/admin/Filters";
import TableShell from "@/components/admin/TableShell";

const STATUS_OPTIONS = ["active", "suspended", "banned"].map((value) => ({
  value,
  label: humanize(value),
}));
const ROLE_OPTIONS = [
  { value: "user", label: "User" },
  { value: "admin", label: "Admin" },
  { value: "super_admin", label: "Super admin" },
];

export default function AdminUsers() {
  useDocumentTitle("Users · Admin");
  const filters = useListFilters();
  const q = filters.get("q");
  const status = filters.get("status");
  const role = filters.get("role");
  const deleted = filters.get("deleted") === "true";

  const list = useAdminList(
    "users",
    "/admin/users",
    {
      q,
      status,
      role,
      deleted: deleted || undefined,
      page: filters.page,
      limit: 15,
    },
    normalizeAdminUser,
    "users"
  );
  const items = list.data?.items ?? [];
  const meta = list.data?.meta;

  return (
    <div className="min-w-0">
      <header>
        <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
          Users
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Everyone with an account. Open a person to manage their status, role,
          and sessions.
        </p>
      </header>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <SearchForm
          key={q}
          initial={q}
          placeholder="Name, username or email"
          onSubmit={(value) => filters.set({ q: value })}
        />
        <SelectFilter
          label="Status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => filters.set({ status: value })}
        />
        <SelectFilter
          label="Role"
          value={role}
          options={ROLE_OPTIONS}
          onChange={(value) => filters.set({ role: value })}
        />
        <label className="flex items-center gap-2 pb-2.5 text-sm">
          <input
            type="checkbox"
            checked={deleted}
            onChange={(event) => filters.set({ deleted: event.target.checked })}
            className="size-4 accent-brand-600"
          />
          Deleted accounts
        </label>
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
            title="No users found"
            message="Try different words or remove a filter."
          />
        )}
        {items.length > 0 && (
          <TableShell caption="Users">
            <thead className="hidden border-b bg-zinc-50 md:table-header-group">
              <tr>
                <th scope="col" className={TH}>User</th>
                <th scope="col" className={TH}>Email</th>
                <th scope="col" className={TH}>Role</th>
                <th scope="col" className={TH}>Status</th>
                <th scope="col" className={TH}>Verified</th>
                <th scope="col" className={TH}>Joined</th>
              </tr>
            </thead>
            <tbody>
              {items.map((user) => (
                <tr
                  key={user.id}
                  className="block border-b px-4 py-4 last:border-b-0 md:table-row md:p-0"
                >
                  {/* Identity — the tappable row anchor on mobile */}
                  <td className={cx(TD, "md:table-cell")}>
                    <Link
                      to={`/admin/users/${user.id}`}
                      className="flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                    >
                      <Avatar user={user} size="sm" />
                      <div className="min-w-0">
                        <span className="block truncate font-medium text-zinc-900 hover:underline dark:text-zinc-100">
                          {displayName(user)}
                        </span>
                        <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                          @{user.username}
                        </span>
                      </div>
                    </Link>
                  </td>

                  {/* Email */}
                  <td className={cx(TD, "flex items-start justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Email
                    </span>
                    <span className="break-all text-right md:text-left">
                      {user.email || "—"}
                    </span>
                  </td>

                  {/* Role */}
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Role
                    </span>
                    <Badge>{humanize(user.role)}</Badge>
                  </td>

                  {/* Status */}
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Status
                    </span>
                    <div className="flex flex-wrap justify-end gap-1 md:justify-start">
                      <Badge tone={statusTone(user.status)}>
                        {humanize(user.status)}
                      </Badge>
                      {user.deleted && <Badge tone="red">Deleted</Badge>}
                    </div>
                  </td>

                  {/* Verified */}
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Verified
                    </span>
                    <span className="text-right md:text-left">
                      {user.verified ? (
                        <Badge tone="green">Verified</Badge>
                      ) : (
                        <span className="text-zinc-500">No</span>
                      )}
                    </span>
                  </td>

                  {/* Joined */}
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Joined
                    </span>
                    <span className="text-right md:text-left">
                      {formatDate(user.createdAt) || "—"}
                    </span>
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
    </div>
  );
}