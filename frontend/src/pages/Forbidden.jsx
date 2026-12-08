import { Link } from "react-router-dom";
import { Lock, ArrowLeft } from "lucide-react";

import Button from "@/components/ui/Button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { cx } from "@/lib/utils";

export default function Forbidden() {
  useDocumentTitle("No access");

  return (
    <section
      className={cx(
        "mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center"
      )}
    >
      {/* Icon + code */}
      <span
        className={cx(
          "flex size-14 items-center justify-center rounded-full",
          "bg-rose-50 text-rose-600",
          "dark:bg-rose-500/10 dark:text-rose-400"
        )}
      >
        <Lock className="size-7" aria-hidden="true" />
      </span>

      <p className="mt-4 text-sm font-semibold uppercase tracking-widest text-rose-600 dark:text-rose-400">
        403 · Forbidden
      </p>

      <h1 className="mt-2 font-serif text-2xl font-bold text-stone-900 sm:text-3xl dark:text-stone-50">
        You don&apos;t have access to this page
      </h1>

      <p className="mt-2 text-sm leading-relaxed text-stone-600 sm:text-base dark:text-stone-400">
        This area is for administrators. If you think that&apos;s a mistake,
        contact the site owner.
      </p>

      <Button as={Link} to="/" className="mt-6">
        <span className="inline-flex items-center gap-1.5">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to home
        </span>
      </Button>
    </section>
  );
}