import { cx } from "@/lib/utils";

// A grey pulsing block shown while content loads
export default function Skeleton({ className }) {
  return <div aria-hidden="true" className={cx("animate-pulse rounded-md bg-zinc-200", className)} />;
}