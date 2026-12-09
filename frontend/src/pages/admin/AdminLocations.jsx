import { useState } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useListFilters } from "@/hooks/useListFilters";
import { useAdminList } from "@/queries/admin";
import { api } from "@/lib/api";
import { TD, TH, normalizeAdminLocation } from "@/lib/admin";
import { extractList } from "@/lib/normalize";
import { normalizeLocation } from "@/lib/settings";
import { timeAgo } from "@/lib/format";
import { displayName } from "@/lib/user";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import { SearchForm } from "@/components/admin/Filters";
import Modal from "@/components/admin/Modal";
import ReasonDialog from "@/components/admin/ReasonDialog";
import TableShell from "@/components/admin/TableShell";

function Person({ user }) {
  if (!user?.username && !user?.firstName) {
    return <span className="text-zinc-400">—</span>;
  }
  return (
    <span className="block min-w-0">
      <span className="block truncate font-medium text-zinc-900 dark:text-zinc-100">
        {displayName(user)}
      </span>
      {user.username && (
        <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
          @{user.username}
        </span>
      )}
    </span>
  );
}

export default function AdminLocations() {
  useDocumentTitle("Locations · Admin");
  const filters = useListFilters();
  const q = filters.get("q");
  const country = filters.get("country");

  const list = useAdminList(
    "locations",
    "/admin/locations",
    { q, country, page: filters.page, limit: 15 },
    normalizeAdminLocation,
    "locations",
    "users"
  );
  const items = list.data?.items ?? [];
  const meta = list.data?.meta;

  const [asking, setAsking] = useState(null); // the person whose history we want
  const [history, setHistory] = useState(null); // { person, places }

  // kept in plain state on purpose: an audited look should not sit in a cache
  const openHistory = async ({ reason }) => {
    const response = await api.get(
      `/admin/locations/users/${asking.id}/history`,
      { params: { reason, limit: 50 } }
    );
    setHistory({
      person: asking.user,
      places: extractList(response, "locations", "history")
        .map(normalizeLocation)
        .filter(Boolean),
    });
  };

  return (
    <div className="min-w-0">
      <header>
        <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
          Locations
        </h1>
      </header>

      <Alert tone="info" className="mt-4 text-sm leading-relaxed">
        These are only people who chose to save their location <em>and</em> to
        share it with administrators. Opening someone's history needs a reason,
        is written to the audit log, and the person is notified.
      </Alert>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <SearchForm
          key={`q-${q}`}
          initial={q}
          label="Person"
          placeholder="Name or username"
          onSubmit={(value) => filters.set({ q: value })}
        />
        <SearchForm
          key={`c-${country}`}
          initial={country}
          label="Country"
          placeholder="e.g. India"
          onSubmit={(value) => filters.set({ country: value })}
        />
      </div>

      <div className="mt-4">
        {list.isLoading && <Skeleton className="h-48 w-full rounded-2xl" />}
        {list.isError && <Alert tone="error">{list.error.message}</Alert>}
        {list.isSuccess && items.length === 0 && (
          <EmptyState
            title="Nobody is sharing a location"
            message="Nobody matches, or nobody has allowed it."
          />
        )}
        {items.length > 0 && (
          <TableShell caption="People sharing their location">
            <thead className="hidden border-b bg-zinc-50 md:table-header-group">
              <tr>
                <th scope="col" className={TH}>Person</th>
                <th scope="col" className={TH}>Latest place</th>
                <th scope="col" className={TH}>Updated</th>
                <th scope="col" className={TH}>
                  <span className="sr-only">History</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((entry) => (
                <tr
                  key={entry.id}
                  className="block border-b px-4 py-4 last:border-b-0 md:table-row md:p-0"
                >
                  <td className={cx(TD, "md:table-cell")}>
                    <Person user={entry.user} />
                  </td>
                  <td className={cx(TD, "flex items-start justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Latest place
                    </span>
                    <span className="break-words text-right md:text-left">
                      {entry.place || "—"}
                    </span>
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Updated
                    </span>
                    <span className="text-right md:text-left">
                      {timeAgo(entry.updatedAt)}
                    </span>
                  </td>
                  <td className={cx(TD, "md:table-cell")}>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setAsking(entry)}
                      className="mt-3 w-full md:mt-0 md:w-auto"
                    >
                      View history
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

      <ReasonDialog
        open={Boolean(asking)}
        title={
          asking
            ? `Open the location history of ${displayName(asking.user)}?`
            : ""
        }
        description="The reason is written to the audit log, and the person will be told that an admin looked."
        confirmLabel="Open history"
        onConfirm={openHistory}
        onClose={() => setAsking(null)}
      />

      <Modal
        open={Boolean(history)}
        title={history ? `Location history: ${displayName(history.person)}` : ""}
        wide
        onClose={() => setHistory(null)}
      >
        {history &&
          (history.places.length === 0 ? (
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              No saved locations.
            </p>
          ) : (
            <ul className="divide-y">
              {history.places.map((place, index) => (
                <li
                  key={place.id ?? index}
                  className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                >
                  <span className="min-w-0 break-words leading-relaxed">
                    {place.place ||
                      (place.latitude !== null
                        ? `≈ ${place.latitude.toFixed(2)}, ${place.longitude?.toFixed(2)}`
                        : "Saved place")}
                    {place.source && (
                      <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">
                        from {place.source}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                    {timeAgo(place.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          ))}
      </Modal>
    </div>
  );
}