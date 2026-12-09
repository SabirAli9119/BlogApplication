import { useState } from "react";
import { Link } from "react-router-dom";
import { POST_STATUSES } from "@/config/admin";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useListFilters } from "@/hooks/useListFilters";
import { useAdminAccess, useAdminAction, useAdminList } from "@/queries/admin";
import { TD, TH, normalizeAdminPost, statusTone } from "@/lib/admin";
import { humanize } from "@/lib/dashboard";
import { formatCount, timeAgo } from "@/lib/format";
import { displayName } from "@/lib/user";
import { cx } from "@/lib/utils";
import Alert from "@/components/ui/Alert";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import { SearchForm, SelectFilter } from "@/components/admin/Filters";
import ReasonDialog from "@/components/admin/ReasonDialog";
import TableShell from "@/components/admin/TableShell";

const STATUS_OPTIONS = POST_STATUSES.map((value) => ({
  value,
  label: humanize(value),
}));

function Author({ author }) {
  if (!author?.username && !author?.firstName) {
    return <span className="text-zinc-400">—</span>;
  }
  return (
    <span className="block min-w-0">
      <span className="block truncate font-medium text-zinc-900 dark:text-zinc-100">
        {displayName(author)}
      </span>
      {author.username && (
        <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
          @{author.username}
        </span>
      )}
    </span>
  );
}

export default function AdminPosts() {
  useDocumentTitle("Posts · Admin");
  const filters = useListFilters();
  const { can } = useAdminAccess();
  const act = useAdminAction();
  const [pending, setPending] = useState(null); // { type, post }

  const q = filters.get("q");
  const status = filters.get("status");
  const featured = filters.get("featured") === "true";
  const deleted = filters.get("deleted") === "true";

  const list = useAdminList(
    "posts",
    "/admin/blogs",
    {
      q,
      status,
      featured: featured || undefined,
      deleted: deleted || undefined,
      page: filters.page,
      limit: 15,
    },
    normalizeAdminPost,
    "blogs",
    "posts"
  );
  const items = list.data?.items ?? [];
  const meta = list.data?.meta;

  const run = (method, path, body, success) =>
    act.mutateAsync({ method, path, body, success });

  const ACTIONS = {
    feature: (post) => ({
      title: post.featured ? "Remove from featured?" : "Feature this story?",
      confirmLabel: post.featured ? "Remove from featured" : "Feature",
      send: (reason) =>
        run(
          "patch",
          `/admin/blogs/${post.id}/feature`,
          { featured: !post.featured, reason },
          post.featured ? "No longer featured" : "Story featured"
        ),
    }),
    unpublish: (post) => ({
      title: "Unpublish this story?",
      description: "It disappears from the site, but the author keeps it.",
      confirmLabel: "Unpublish",
      send: (reason) =>
        run(
          "patch",
          `/admin/blogs/${post.id}/status`,
          { status: "unpublished", reason },
          "Story unpublished"
        ),
    }),
    publish: (post) => ({
      title: "Publish this story again?",
      confirmLabel: "Publish",
      send: (reason) =>
        run(
          "patch",
          `/admin/blogs/${post.id}/status`,
          { status: "published", reason },
          "Story published"
        ),
    }),
    remove: (post) => ({
      title: "Remove this story?",
      description:
        "Removing is a moderation decision: the author is told, and can appeal.",
      confirmLabel: "Remove",
      danger: true,
      send: (reason) =>
        run(
          "patch",
          `/admin/blogs/${post.id}/status`,
          { status: "removed", reason },
          "Story removed"
        ),
    }),
    delete: (post) => ({
      title: "Delete this story?",
      description:
        "It is hidden straight away and permanently removed after the retention period.",
      confirmLabel: "Delete",
      danger: true,
      send: (reason) =>
        run("delete", `/admin/blogs/${post.id}`, { reason }, "Story deleted"),
    }),
    restore: (post) => ({
      title: "Restore this story?",
      description:
        "Only possible inside the restore window, and not if the author deleted it themselves.",
      confirmLabel: "Restore",
      send: (reason) =>
        run(
          "post",
          `/admin/blogs/${post.id}/restore`,
          { reason },
          "Story restored"
        ),
    }),
  };

  const buttonsFor = (post) => {
    const buttons = [];
    if (can("blogs:feature") && post.status === "published" && !post.deleted)
      buttons.push(["feature", post.featured ? "Unfeature" : "Feature"]);
    if (can("blogs:edit_any") && !post.deleted) {
      if (post.status === "published") buttons.push(["unpublish", "Unpublish"]);
      if (post.status === "unpublished" || post.status === "removed")
        buttons.push(["publish", "Publish"]);
      if (post.status !== "removed") buttons.push(["remove", "Remove"]);
    }
    if (can("blogs:delete_any"))
      buttons.push(post.deleted ? ["restore", "Restore"] : ["delete", "Delete"]);
    return buttons;
  };

  const current = pending ? ACTIONS[pending.type](pending.post) : null;

  return (
    <div className="min-w-0">
      <header>
        <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
          Posts
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Every story on the site. Actions are permission-checked and written to
          the audit log.
        </p>
      </header>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <SearchForm
          key={q}
          initial={q}
          placeholder="Title or words"
          onSubmit={(value) => filters.set({ q: value })}
        />
        <SelectFilter
          label="Status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => filters.set({ status: value })}
        />
        <div className="flex flex-wrap gap-4 pb-2.5">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => filters.set({ featured: e.target.checked })}
              className="size-4 accent-brand-600"
            />
            Featured only
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={deleted}
              onChange={(e) => filters.set({ deleted: e.target.checked })}
              className="size-4 accent-brand-600"
            />
            Deleted
          </label>
        </div>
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
            title="No stories found"
            message="Try different words or remove a filter."
          />
        )}
        {items.length > 0 && (
          <TableShell caption="Posts">
            <thead className="hidden border-b bg-zinc-50 md:table-header-group">
              <tr>
                <th scope="col" className={TH}>Story</th>
                <th scope="col" className={TH}>Author</th>
                <th scope="col" className={TH}>Status</th>
                <th scope="col" className={TH}>Numbers</th>
                <th scope="col" className={TH}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((post) => (
                <tr
                  key={post.id}
                  className="block border-b px-4 py-4 last:border-b-0 md:table-row md:p-0"
                >
                  {/* Title + date */}
                  <td className={cx(TD, "md:table-cell")}>
                    <div className="min-w-0 md:max-w-xs">
                      {post.status === "published" && post.slug ? (
                        <Link
                          to={`/blog/${post.slug}`}
                          className="block break-words font-medium text-zinc-900 hover:underline dark:text-zinc-100"
                        >
                          {post.title}
                        </Link>
                      ) : (
                        <span className="block break-words font-medium text-zinc-900 dark:text-zinc-100">
                          {post.title}
                        </span>
                      )}
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        {post.publishedAt ? timeAgo(post.publishedAt) : "Not published"}
                      </p>
                    </div>
                  </td>

                  {/* Author */}
                  <td className={cx(TD, "flex items-start justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Author
                    </span>
                    <Author author={post.author} />
                  </td>

                  {/* Status badges */}
                  <td className={cx(TD, "md:table-cell")}>
                    <div className="flex flex-wrap gap-1">
                      <Badge tone={statusTone(post.status)}>
                        {humanize(post.status || "unknown")}
                      </Badge>
                      {post.featured && <Badge tone="blue">Featured</Badge>}
                      {post.deleted && <Badge tone="red">Deleted</Badge>}
                      {post.locked && <Badge tone="red">Locked</Badge>}
                    </div>
                  </td>

                  {/* Numbers */}
                  <td className={cx(TD, "md:table-cell")}>
                    <span className="text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
                      <span className="font-medium text-zinc-900 dark:text-zinc-200">
                        {formatCount(post.views)}
                      </span>{" "}
                      views ·{" "}
                      <span className="font-medium text-zinc-900 dark:text-zinc-200">
                        {formatCount(post.likes)}
                      </span>{" "}
                      likes ·{" "}
                      <span className="font-medium text-zinc-900 dark:text-zinc-200">
                        {formatCount(post.comments)}
                      </span>{" "}
                      comments
                    </span>
                  </td>

                  {/* Actions */}
                  <td className={cx(TD, "md:table-cell")}>
                    <div className="mt-3 flex flex-wrap gap-2 md:mt-0 md:justify-end">
                      {buttonsFor(post).map(([type, label]) => (
                        <Button
                          key={type}
                          variant="ghost"
                          size="sm"
                          onClick={() => setPending({ type, post })}
                        >
                          {label}
                        </Button>
                      ))}
                    </div>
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
        open={Boolean(current)}
        title={current?.title}
        description={
          pending
            ? `${pending.post.title}. ${current?.description ?? ""}`.trim()
            : undefined
        }
        confirmLabel={current?.confirmLabel}
        danger={current?.danger}
        onConfirm={current ? ({ reason }) => current.send(reason) : undefined}
        onClose={() => setPending(null)}
      />
    </div>
  );
}