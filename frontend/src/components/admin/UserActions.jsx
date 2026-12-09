import { useState } from "react";
import { ROLE_OPTIONS } from "@/config/admin";
import { humanize } from "@/lib/dashboard";
import { useAdminAccess, useAdminAction } from "@/queries/admin";
import Button from "@/components/ui/Button";
import Switch from "@/components/ui/Switch";
import SelectField from "@/components/forms/SelectField";
import TextField from "@/components/forms/TextField";
import ReasonDialog from "./ReasonDialog";

export default function UserActions({ user }) {
  const { can } = useAdminAccess();
  const act = useAdminAction();

  const [dialog, setDialog] = useState(null);
  const [status, setStatus] = useState("suspended");
  const [until, setUntil] = useState("");
  const [role, setRole] = useState("user");
  const [restrictions, setRestrictions] = useState({});

  const base = `/admin/users/${user.id}`;
  const close = () => setDialog(null);
  const run = (method, path, body, success) =>
    act.mutateAsync({ method, path, body, success });

  const statusOptions = [
    ...(user.status !== "active"
      ? [{ value: "active", label: "Active (lift the restriction)" }]
      : []),
    ...(can("users:suspend") && user.status !== "suspended"
      ? [{ value: "suspended", label: "Suspended" }]
      : []),
    ...(can("users:ban") && user.status !== "banned"
      ? [{ value: "banned", label: "Banned" }]
      : []),
  ];
  const canChangeStatus =
    (can("users:suspend") || can("users:ban")) && statusOptions.length > 0;
  const restrictionKeys = user.restrictions
    ? Object.keys(user.restrictions).filter(
        (key) => typeof user.restrictions[key] === "boolean"
      )
    : [];

  const dialogs = {
    status: {
      title: `Change the status of @${user.username}`,
      confirmLabel: "Change status",
      danger: status === "banned",
      description:
        "Suspended and banned people are signed out and can't log in. They are told, and can appeal.",
      fields: (
        <div className="space-y-4">
          <SelectField
            label="New status"
            placeholder="Choose…"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={statusOptions}
          />
          {status === "suspended" && (
            <TextField
              label="Suspended until (optional)"
              type="datetime-local"
              value={until}
              onChange={(e) => setUntil(e.target.value)}
              hint="Leave empty to suspend until an admin lifts it."
            />
          )}
        </div>
      ),
      onConfirm: ({ reason }) =>
        run(
          "patch",
          `${base}/status`,
          {
            status,
            reason,
            ...(status === "suspended" && until
              ? { until: new Date(until).toISOString() }
              : {}),
          },
          "Status updated"
        ),
    },
    role: {
      title: `Change the role of @${user.username}`,
      confirmLabel: "Change role",
      description:
        "The change applies immediately, with the same login. You can't change your own role, or the role of someone with the same or a higher role.",
      fields: (
        <SelectField
          label="New role"
          placeholder="Choose…"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          options={ROLE_OPTIONS}
        />
      ),
      onConfirm: ({ reason }) =>
        run("patch", `${base}/role`, { role, reason }, "Role updated"),
    },
    verify: {
      title: user.verified
        ? `Remove verification from @${user.username}?`
        : `Verify @${user.username}?`,
      confirmLabel: user.verified ? "Remove verification" : "Verify",
      onConfirm: ({ reason }) =>
        run(
          "patch",
          `${base}/verify`,
          { verified: !user.verified, reason },
          user.verified ? "Verification removed" : "Account verified"
        ),
    },
    restrictions: {
      title: `Restrictions for @${user.username}`,
      confirmLabel: "Save restrictions",
      description: "Switch on what this person is stopped from doing.",
      fields: (
        <div className="divide-y divide-zinc-100 rounded-lg border px-3 dark:divide-zinc-800 dark:border-zinc-800">
          {restrictionKeys.map((key) => (
            <Switch
              key={key}
              label={humanize(key)}
              checked={Boolean(restrictions[key])}
              onChange={(next) =>
                setRestrictions((current) => ({ ...current, [key]: next }))
              }
            />
          ))}
        </div>
      ),
      onConfirm: ({ reason }) =>
        run(
          "put",
          `${base}/restrictions`,
          { restrictions: { ...user.restrictions, ...restrictions }, reason },
          "Restrictions saved"
        ),
    },
    sessions: {
      title: `Sign @${user.username} out everywhere?`,
      confirmLabel: "Sign out everywhere",
      danger: true,
      description: "Every device they are signed in on will be signed out.",
      onConfirm: ({ reason }) =>
        run("post", `${base}/revoke-sessions`, { reason }, "Signed out everywhere"),
    },
    restore: {
      title: `Restore the account of @${user.username}?`,
      confirmLabel: "Restore account",
      description:
        "Only possible while the account is still inside its retention period.",
      onConfirm: ({ reason }) =>
        run("post", `${base}/restore`, { reason }, "Account restored"),
    },
  };

  const current = dialog ? dialogs[dialog] : null;

  return (
    <section
      aria-labelledby="actions-heading"
      className="rounded-2xl border bg-white p-4 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <header>
        <h2
          id="actions-heading"
          className="font-serif text-lg font-bold sm:text-xl dark:text-zinc-100"
        >
          Actions
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Every action needs a reason and is written to the audit log.
        </p>
      </header>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
        {canChangeStatus && (
          <Button
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={() => {
              setStatus(statusOptions[0].value);
              setUntil("");
              setDialog("status");
            }}
          >
            Change status
          </Button>
        )}
        {can("users:manage_roles") && (
          <Button
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={() => {
              setRole(user.role === "admin" ? "user" : "admin");
              setDialog("role");
            }}
          >
            Change role
          </Button>
        )}
        {can("users:verify") && (
          <Button
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={() => setDialog("verify")}
          >
            {user.verified ? "Remove verification" : "Verify account"}
          </Button>
        )}
        {can("users:restrict") && restrictionKeys.length > 0 && (
          <Button
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={() => {
              setRestrictions({});
              setDialog("restrictions");
            }}
          >
            Restrictions
          </Button>
        )}
        {can("users:revoke_sessions") && (
          <Button
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={() => setDialog("sessions")}
          >
            Sign out everywhere
          </Button>
        )}
        {can("users:restore") && user.deleted && (
          <Button className="w-full sm:w-auto" onClick={() => setDialog("restore")}>
            Restore account
          </Button>
        )}
      </div>

      <ReasonDialog
        open={Boolean(current)}
        title={current?.title}
        description={current?.description}
        confirmLabel={current?.confirmLabel}
        danger={current?.danger}
        onConfirm={current?.onConfirm}
        onClose={close}
      >
        {current?.fields}
      </ReasonDialog>
    </section>
  );
}