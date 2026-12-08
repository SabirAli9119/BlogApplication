import SkipLink from "@/components/layout/SkipLink";
import Header from "@/components/layout/Header";
import SidebarShell from "@/components/layout/SidebarShell";
import { dashboardNav } from "@/config/navigation";
import { cx } from "@/lib/utils";

/* ---------------------------------- Layout -------------------------------- */

export default function DashboardLayout() {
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

      {/* Dashboard content */}
      <main
        id="main"
        aria-label="Dashboard"
        className="flex min-h-0 w-full flex-1 flex-col"
      >
        <SidebarShell title="Dashboard" items={dashboardNav} />
      </main>
    </div>
  );
}