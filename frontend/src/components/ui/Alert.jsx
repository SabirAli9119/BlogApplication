import { cx } from "@/lib/utils";

const tones = {
  error: "border-red-200 bg-red-50 text-red-800",
  success: "border-brand-200 bg-brand-50 text-brand-900",
  info: "border-zinc-200 bg-zinc-50 text-zinc-800",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
};

export default function Alert({ tone = "info", title, children, className }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cx("rounded-lg border px-4 py-3 text-sm", tones[tone], className)}
    >
      {title && <p className="font-medium">{title}</p>}
      {children && <div className={title ? "mt-1" : undefined}>{children}</div>}
    </div>
  );
}