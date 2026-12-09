import { useMemo, useState } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAuth } from "@/hooks/useAuth";
import { useAdminAction, useAdminData, useAdminList } from "@/queries/admin";
import { groupPermissions, normalizePermissionCatalogue, normalizeRole } from "@/lib/admin";
import { humanize } from "@/lib/dashboard";
import { getRole } from "@/lib/user";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import Switch from "@/components/ui/Switch";
import ReasonDialog from "@/components/admin/ReasonDialog";

function RoleEditor({ role, catalogue, canEdit }) {
  const act = useAdminAction();
  const [selected, setSelected] = useState(() => new Set(role.permissions));
  const [asking, setAsking] = useState(false);

  const groups = useMemo(() => groupPermissions(catalogue), [catalogue]);
  const editable = canEdit && !role.locked;
  const dirty =
    selected.size !== role.permissions.length ||
    role.permissions.some((key) => !selected.has(key));

  const toggle = (key, on) =>
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });

  const selectedCount = selected.size;

  return (
    <div className="min-w-0">
      {role.locked && (
        <Alert tone="info" className="text-sm leading-relaxed">
          The Super Admin role always has every permission and can't be changed.
        </Alert>
      )}
      {!role.locked && !canEdit && (
        <Alert tone="info" className="text-sm leading-relaxed">
          Only a Super Admin can change permissions. You can look, but not save.
        </Alert>
      )}

      <div className="mt-4 space-y-4 sm:space-y-5">
        {[...groups.entries()].map(([group, entries]) => (
          <fieldset
            key={group}
            className="rounded-2xl border bg-white p-4 shadow-sm sm:p-5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <legend className="px-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {humanize(group)}
              <span className="ml-2 text-xs font-normal text-zinc-500 dark:text-zinc-400">
                {entries.filter((e) => role.locked || selected.has(e.key)).length}/{entries.length}
              </span>
            </legend>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {entries.map((entry) => (
                <Switch
                  key={entry.key}
                  label={humanize(
                    entry.key.split(":").slice(1).join(" ") || entry.key
                  )}
                  description={entry.label ?? entry.key}
                  checked={role.locked || selected.has(entry.key)}
                  disabled={!editable}
                  onChange={(on) => toggle(entry.key, on)}
                />
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      {editable && (
        <div className="sticky bottom-0 z-10 mt-5 flex flex-col gap-2 border-t bg-white/95 py-3 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:rounded-b-2xl dark:border-zinc-800 dark:bg-zinc-900/95">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {dirty
              ? `${selectedCount} of ${catalogue.length} permissions selected — unsaved changes`
              : `${selectedCount} of ${catalogue.length} permissions selected`}
          </p>
          <Button
            disabled={!dirty}
            onClick={() => setAsking(true)}
            className="w-full sm:w-auto"
          >
            Save permissions
          </Button>
        </div>
      )}

      <ReasonDialog
        open={asking}
        title={`Change the permissions of ${role.label}?`}
        description="People with this role get the new permissions straight away (within about half a minute)."
        confirmLabel="Save permissions"
        onConfirm={({ reason }) =>
          act.mutateAsync({
            method: "put",
            path: `/admin/roles/${role.id}/permissions`,
            body: { permissions: [...selected], reason },
            success: "Permissions updated",
          })
        }
        onClose={() => setAsking(false)}
      />
    </div>
  );
}

export default function AdminRoles() {
  useDocumentTitle("Roles · Admin");
  const { user } = useAuth();
  const roles = useAdminList("roles", "/admin/roles", {}, normalizeRole, "roles");
  const catalogueQuery = useAdminData("permissions", "/admin/permissions");
  const [chosen, setChosen] = useState(null);

  const roleList = roles.data?.items ?? [];
  const catalogue = useMemo(
    () => normalizePermissionCatalogue(catalogueQuery.data),
    [catalogueQuery.data]
  );
  const role = roleList.find((entry) => entry.id === chosen) ?? roleList[0];

  return (
    <div className="min-w-0">
      <header>
        <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
          Roles & permissions
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Pick a role, then choose what people with that role can do. Changes
          take effect within about half a minute.
        </p>
      </header>

      {(roles.isLoading || catalogueQuery.isLoading) && (
        <Skeleton className="mt-6 h-64 w-full rounded-2xl" />
      )}
      {roles.isError && (
        <Alert tone="error" className="mt-6 text-sm">
          {roles.error.message}
        </Alert>
      )}
      {catalogueQuery.isError && (
        <Alert tone="error" className="mt-6 text-sm">
          {catalogueQuery.error.message}
        </Alert>
      )}

      {role && catalogue.length > 0 && (
        <>
          {/* Role picker: horizontally scrollable on phones, wraps on larger screens */}
          <div
            role="group"
            aria-label="Choose a role"
            className="mt-6 -mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:overflow-visible sm:px-0 sm:pb-0"
          >
            <div className="flex gap-2 sm:flex-wrap">
              {roleList.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={entry.id === role.id}
                  onClick={() => setChosen(entry.id)}
                  className={cx(
                    "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2",
                    entry.id === role.id
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  )}
                >
                  {entry.label}
                  {entry.locked && (
                    <span className="ml-1.5 text-xs opacity-70">·</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            {/* key restarts the editor when you pick another role or the saved permissions change */}
            <RoleEditor
              key={`${role.id}:${role.permissions.join(",")}`}
              role={role}
              catalogue={catalogue}
              canEdit={getRole(user) === "super_admin"}
            />
          </div>
        </>
      )}
    </div>
  );
}