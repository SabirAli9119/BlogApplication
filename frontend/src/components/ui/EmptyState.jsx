import { cx } from "@/lib/utils";

export default function EmptyState({ title, message, action, className }) {
  return (
    <div className={cx("rounded-2xl border border-dashed bg-zinc-50 px-6 py-12 text-center", className)}>
      <h3 className="font-serif text-xl font-bold">{title}</h3>
      {message && <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}