import { useDocumentTitle } from "@/hooks/useDocumentTitle";

// Stands in for screens we build in later phases
export default function Placeholder({ title, phase, children }) {
  useDocumentTitle(title);
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <p className="mb-3 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
        Coming in {phase}
      </p>
      <h1 className="font-serif text-3xl font-bold tracking-tight">{title}</h1>
      {children && <p className="mt-3 text-zinc-600">{children}</p>}
    </section>
  );
}