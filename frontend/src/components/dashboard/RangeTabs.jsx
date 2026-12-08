import { RANGES } from "@/config/dashboard";
import { cx } from "@/lib/utils";

export default function RangeTabs({ value, onChange }) {
  return (
    <div role="group" aria-label="Time range" className="inline-flex rounded-full bg-zinc-100 p-0.5 text-sm">
      {RANGES.map((range) => (
        <button
          key={range.value}
          type="button"
          aria-pressed={range.value === value}
          onClick={() => onChange(range.value)}
          className={cx("rounded-full px-3 py-1", range.value === value ? "bg-white font-medium shadow-sm" : "text-zinc-600")}
        >
          {range.label}
        </button>
      ))}
    </div>
  );
}