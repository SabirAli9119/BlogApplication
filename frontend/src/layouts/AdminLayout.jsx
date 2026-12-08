import { ShieldCheck } from "lucide-react";

import SkipLink from "@/components/layout/SkipLink";
import Header from "@/components/layout/Header";
import SidebarShell from "@/components/layout/SidebarShell";
import { adminNav } from "@/config/navigation";
import { cx } from "@/lib/utils";

/* ------------------------------ Admin notice ------------------------------ */

function AdminNotice() {
  return (
    <div
      role="region"
      aria-label="Admin security notice"
      className={cx(
        "border-b",
        // Amber reads as "attention/privileged" without being alarming like red
        "border-amber-200/70 bg-amber-50",
        "dark:border-amber-500/20 dark:bg-amber-500/[0.07]"
      )}
    >
      <div className="mx-auto flex w-full max-w-7xl items-center justify-center gap-2 px-4 py-2 sm:px-6 lg:px-8">
        <ShieldCheck
          className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <p className="text-center text-xs font-medium text-amber-900 dark:text-amber-200">
          Admin area. Every action here is recorded in the audit log.
        </p>
      </div>
    </div>
  );
}

/* ---------------------------------- Layout -------------------------------- */

export default function AdminLayout() {
  return (
    <div
      className={cx(
        "flex min-h-screen w-full flex-col overflow-x-hidden",
        "bg-stone-50 text-stone-900",
        "dark:bg-stone-950 dark:text-stone-100"
      )}
    >
      <SkipLink />

      {/* Main application header */}
      <Header />

      {/* Admin security notice */}
      <AdminNotice />

      {/* Admin dashboard content */}
      <main
        id="main"
        aria-label="Administration dashboard"
        className="flex min-h-0 w-full flex-1 flex-col"
      >
        <SidebarShell title="Admin" items={adminNav} />
      </main>
    </div>
  );
}