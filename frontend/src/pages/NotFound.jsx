import { Link } from "react-router-dom";
import { ArrowLeft, Compass, Home, Search } from "lucide-react";

import Button from "@/components/ui/Button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { cx } from "@/lib/utils";

export default function NotFound() {
  useDocumentTitle("Page not found");

  return (
    <section className="relative flex min-h-[70vh] w-full items-center justify-center overflow-hidden px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Decorative background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-100/60 blur-3xl sm:size-80 dark:bg-emerald-500/10" />
        <div className="absolute left-[10%] top-[15%] size-20 rounded-full bg-emerald-200/40 blur-2xl dark:bg-emerald-500/[0.08]" />
        <div className="absolute bottom-[12%] right-[8%] size-28 rounded-full bg-teal-200/40 blur-2xl dark:bg-teal-500/10" />
      </div>

      <div className="relative mx-auto flex w-full max-w-xl flex-col items-center text-center">
        {/* 404 illustration */}
        <div className="relative mb-6 flex size-32 items-center justify-center sm:mb-8 sm:size-40">
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-emerald-100 to-teal-200 shadow-inner dark:from-emerald-500/15 dark:to-teal-500/10" />
          <div className="absolute inset-3 rounded-full border border-white/70 dark:border-white/10" />

          <div className="relative flex flex-col items-center">
            <Compass
              className="size-10 text-emerald-700 sm:size-12 dark:text-emerald-400"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span className="mt-1 text-3xl font-black tracking-widest text-emerald-800 sm:text-4xl dark:text-emerald-300">
              404
            </span>
          </div>

          <span
            aria-hidden="true"
            className="absolute -right-1 top-3 size-4 rounded-full border-4 border-white bg-emerald-400 dark:border-stone-950"
          />
          <span
            aria-hidden="true"
            className="absolute -bottom-1 left-3 size-3 rounded-full bg-teal-400"
          />
        </div>

        {/* Eyebrow badge */}
        <span
          className={cx(
            "inline-flex items-center gap-2 rounded-full px-3 py-1",
            "border border-emerald-200 bg-emerald-50 text-xs font-bold uppercase tracking-widest text-emerald-700",
            "dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
          )}
        >
          <Search className="size-3.5" aria-hidden="true" />
          Page not found
        </span>

        {/* Title */}
        <h1 className="mt-5 max-w-lg font-serif text-3xl font-bold leading-tight tracking-tight text-stone-900 sm:text-4xl md:text-5xl dark:text-stone-50">
          Looks like you&apos;ve lost your way.
        </h1>

        {/* Description */}
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-stone-600 sm:text-base dark:text-stone-400">
          We couldn&apos;t find the page you&apos;re looking for. The link may
          be broken, or the page may have been moved or removed.
        </p>

        {/* Actions */}
        <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Button as={Link} to="/" className="w-full justify-center gap-2 px-6 sm:w-auto">
            <Home className="size-4" aria-hidden="true" />
            Back to home
          </Button>

          <Button
            as="button"
            type="button"
            variant="secondary"
            onClick={() => window.history.back()}
            className="w-full justify-center gap-2 px-6 sm:w-auto"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Go back
          </Button>
        </div>

        {/* Footer line */}
        <p className="mt-8 text-xs text-stone-400 dark:text-stone-500">
          Error code{" "}
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            404
          </span>{" "}
          · Nothing to see here
        </p>
      </div>
    </section>
  );
}