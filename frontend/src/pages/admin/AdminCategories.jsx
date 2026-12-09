import { useState } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAdminAction, useAdminList } from "@/queries/admin";
import { TD, TH, normalizeAdminCategory } from "@/lib/admin";
import Alert from "@/components/ui/Alert";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import Switch from "@/components/ui/Switch";
import TextField from "@/components/forms/TextField";
import TextareaField from "@/components/forms/TextareaField";
import ReasonDialog from "@/components/admin/ReasonDialog";
import TableShell from "@/components/admin/TableShell";

export default function AdminCategories() {
  useDocumentTitle("Categories · Admin");
  const list = useAdminList(
    "categories",
    "/admin/categories",
    {},
    normalizeAdminCategory,
    "categories"
  );
  const act = useAdminAction();
  const items = list.data?.items ?? [];

  const [dialog, setDialog] = useState(null); // { type: "create" | "edit" | "delete", category? }
  const [form, setForm] = useState({ name: "", description: "", isActive: true });

  const run = (method, path, body, success) =>
    act.mutateAsync({ method, path, body, success });
  const bind = (field) => ({
    value: form[field],
    onChange: (event) =>
      setForm((current) => ({ ...current, [field]: event.target.value })),
  });

  const fields = (
    <div className="space-y-4">
      <TextField label="Name" {...bind("name")} placeholder="e.g. Design" />
      <TextareaField
        label="Description (optional)"
        rows={2}
        {...bind("description")}
        placeholder="A short line shown next to the topic."
      />
      <Switch
        label="Visible on the site"
        checked={form.isActive}
        onChange={(next) => setForm((current) => ({ ...current, isActive: next }))}
      />
    </div>
  );

  const body = (reason) => ({
    name: form.name.trim(),
    description: form.description.trim(),
    isActive: form.isActive,
    reason,
  });

  const DIALOGS = {
    create: () => ({
      title: "New category",
      confirmLabel: "Create",
      fields,
      send: (reason) =>
        run("post", "/admin/categories", body(reason), "Category created"),
    }),
    edit: ({ category }) => ({
      title: `Edit “${category.name}”`,
      confirmLabel: "Save",
      fields,
      send: (reason) =>
        run("put", `/admin/categories/${category.id}`, body(reason), "Category saved"),
    }),
    delete: ({ category }) => ({
      title: `Delete “${category.name}”?`,
      description: "Stories in this category keep existing, but lose this topic.",
      confirmLabel: "Delete",
      danger: true,
      send: (reason) =>
        run("delete", `/admin/categories/${category.id}`, { reason }, "Category deleted"),
    }),
  };
  const current = dialog ? DIALOGS[dialog.type](dialog) : null;

  const openCreate = () => {
    setForm({ name: "", description: "", isActive: true });
    setDialog({ type: "create" });
  };
  const openEdit = (category) => {
    setForm({
      name: category.name,
      description: category.description ?? "",
      isActive: category.isActive,
    });
    setDialog({ type: "edit", category });
  };

  return (
    <div className="min-w-0">
      <header className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
            Categories
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Topics that group stories across the site.
          </p>
        </div>
        <Button onClick={openCreate} className="w-full sm:w-auto">
          New category
        </Button>
      </header>

      <div className="mt-4">
        {list.isLoading && <Skeleton className="h-48 w-full rounded-2xl" />}
        {list.isError && <Alert tone="error">{list.error.message}</Alert>}
        {list.isSuccess && items.length === 0 && (
          <EmptyState
            title="No categories yet"
            action={<Button onClick={openCreate}>Create the first one</Button>}
          />
        )}
        {items.length > 0 && (
          <TableShell caption="Categories">
            <thead className="hidden border-b bg-zinc-50 md:table-header-group">
              <tr>
                <th scope="col" className={TH}>Name</th>
                <th scope="col" className={TH}>Stories</th>
                <th scope="col" className={TH}>Visible</th>
                <th scope="col" className={TH}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((category) => (
                <tr
                  key={category.id}
                  className="block border-b px-4 py-4 last:border-b-0 md:table-row md:p-0"
                >
                  <td className={cx(TD, "md:table-cell")}>
                    <span className="block break-words font-medium text-zinc-900 dark:text-zinc-100">
                      {category.name}
                    </span>
                    {category.slug && (
                      <span className="mt-0.5 block break-all text-xs text-zinc-500 dark:text-zinc-400">
                        /{category.slug}
                      </span>
                    )}
                    {category.description && (
                      <span className="mt-1 block text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                        {category.description}
                      </span>
                    )}
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Stories
                    </span>
                    <span className="tabular-nums">{category.postCount}</span>
                  </td>
                  <td className={cx(TD, "flex items-center justify-between gap-3 md:table-cell")}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 md:hidden">
                      Visible
                    </span>
                    {category.isActive ? (
                      <Badge tone="green">Visible</Badge>
                    ) : (
                      <Badge>Hidden</Badge>
                    )}
                  </td>
                  <td className={cx(TD, "md:table-cell")}>
                    <div className="mt-3 flex gap-2 md:mt-0 md:justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(category)}
                        className="flex-1 md:flex-none"
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex-1 text-red-600 hover:bg-red-50 hover:text-red-700 md:flex-none dark:hover:bg-red-500/10"
                        onClick={() => setDialog({ type: "delete", category })}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </div>

      <ReasonDialog
        open={Boolean(current)}
        title={current?.title}
        description={current?.description}
        confirmLabel={current?.confirmLabel}
        danger={current?.danger}
        onConfirm={current ? ({ reason }) => current.send(reason) : undefined}
        onClose={() => setDialog(null)}
      >
        {current?.fields}
      </ReasonDialog>
    </div>
  );
}