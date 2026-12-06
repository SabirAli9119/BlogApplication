import Spinner from "@/components/ui/Spinner";

export default function PageLoader({ label = "Loading…" }) {
  return (
    <div role="status" className="flex min-h-[40vh] items-center justify-center text-brand-600">
      <Spinner className="size-8" />
      <span className="sr-only">{label}</span>
    </div>
  );
}