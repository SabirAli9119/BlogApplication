import { Link, useParams } from "react-router-dom";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAdminItem } from "@/queries/admin";
import { normalizeAdminUser, statusTone } from "@/lib/admin";
import { humanize } from "@/lib/dashboard";
import { formatDate, timeAgo } from "@/lib/format";
import { displayName } from "@/lib/user";
import Alert from "@/components/ui/Alert";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import DevJson from "@/components/dashboard/DevJson";
import UserActions from "@/components/admin/UserActions";

function Fact({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </dt>
      <dd className="mt-0.5 break-words text-sm font-medium text-zinc-900 dark:text-zinc-100">
        {children}
      </dd>
    </div>
  );
}

export default function AdminUserDetail() {
  const { id } = useParams();
  const query = useAdminItem("user", `/admin/users/${id}`, normalizeAdminUser, "user");
  const user = query.data;
  useDocumentTitle(user ? `@${user.username} · Admin` : "User · Admin");

  if (query.isLoading) return <Skeleton className="h-64 w-full rounded-2xl" />;

  if (query.isError) {
    if (query.error.status === 404) {
      return (
        <EmptyState
          title="User not found"
          action={
            <Button as={Link} to="/admin/users">
              Back to users
            </Button>
          }
        />
      );
    }
    return (
      <Alert tone="error" className="text-sm">
        {query.error.message}
      </Alert>
    );
  }

  const restrictionEntries = user.restrictions
    ? Object.entries(user.restrictions)
    : [];

  return (
    <div className="min-w-0 space-y-6">
      <Link
        to="/admin/users"
        className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline dark:text-brand-400"
      >
        ← All users
      </Link>

      {/* Identity card */}
      <section className="rounded-2xl border bg-white p-4 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="shrink-0">
            <Avatar user={user} size="lg" />
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="truncate font-serif text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              {displayName(user)}
            </h1>
            <p className="mt-0.5 break-all text-sm text-zinc-500 dark:text-zinc-400">
              @{user.username}
              {user.email && (
                <>
                  <span className="hidden sm:inline"> · </span>
                  <span className="block sm:inline">{user.email}</span>
                </>
              )}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <Badge>{humanize(user.role)}</Badge>
              <Badge tone={statusTone(user.status)}>{humanize(user.status)}</Badge>
              {user.verified && <Badge tone="blue">Verified</Badge>}
              {user.deleted && <Badge tone="red">Deleted</Badge>}
            </div>
          </div>

          <div className="sm:shrink-0">
            <Button
              as={Link}
              to={`/u/${user.username}`}
              variant="secondary"
              size="sm"
              className="w-full sm:w-auto"
            >
              Public profile
            </Button>
          </div>
        </div>

        <dl className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-3 dark:border-zinc-800">
          <Fact label="Joined">{formatDate(user.createdAt) || "—"}</Fact>
          <Fact label="Last login">
            {user.lastLoginAt ? timeAgo(user.lastLoginAt) : "—"}
          </Fact>
          {user.suspendedUntil && (
            <Fact label="Suspended until">
              {new Date(user.suspendedUntil).toLocaleString()}
            </Fact>
          )}
        </dl>

        {restrictionEntries.length > 0 && (
          <div className="mt-4 border-t pt-4 dark:border-zinc-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Restrictions
            </p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {restrictionEntries.map(([key, value]) => (
                <li key={key}>
                  <Badge tone={value === true ? "red" : "neutral"}>
                    {humanize(key)}: {String(value)}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <UserActions user={user} />

      <DevJson data={user.raw} label="User, raw answer (development only)" />
    </div>
  );
}