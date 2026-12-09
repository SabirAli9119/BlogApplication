import { cx } from "@/lib/utils";

const TONES = {
  neutral: "bg-zinc-100 text-zinc-700",
  green: "bg-brand-100 text-brand-700",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-700",
  blue: "bg-blue-100 text-blue-700",
};

export default function Badge({ tone = "neutral", children }) {
  return <span className={cx("inline-block rounded-full px-2.5 py-0.5 text-xs font-medium", TONES[tone])}>{children}</span>;
}