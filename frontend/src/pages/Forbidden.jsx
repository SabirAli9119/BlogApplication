import { Link } from "react-router-dom";
import Button from "@/components/ui/Button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function Forbidden() {
  useDocumentTitle("No access");
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold text-red-600">403</p>
      <h1 className="mt-2 font-serif text-3xl font-bold">You don't have access to this page</h1>
      <p className="mt-2 text-zinc-600">This area is for administrators. If you think that's a mistake, contact the site owner.</p>
      <Button as={Link} to="/" className="mt-6">Back to home</Button>
    </section>
  );
}