import { formatCount } from "@/lib/format";

export default function StatCard({ label, value }) {
  return (
    <div className="rounded-2xl border bg-white p-5">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-1 font-serif text-3xl font-bold tracking-tight">{formatCount(value)}</p>
    </div>
  );
}