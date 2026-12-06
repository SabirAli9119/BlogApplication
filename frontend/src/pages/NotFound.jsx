import { Link } from "react-router-dom";
import Button from "@/components/ui/Button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function NotFound() {
  useDocumentTitle("Page not found");
  return (
    <section className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold text-brand-600">404</p>
      <h1 className="mt-2 font-serif text-3xl font-bold">We can't find that page</h1>
      <p className="mt-2 text-zinc-600">The link may be broken, or the page may have been removed.</p>
      <Button as={Link} to="/" className="mt-6">Back to home</Button>
    </section>
  );
}