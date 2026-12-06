import SkipLink from "@/components/layout/SkipLink";
import Header from "@/components/layout/Header";
import SidebarShell from "@/components/layout/SidebarShell";
import { dashboardNav } from "@/config/navigation";

export default function DashboardLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <Header />
      <main id="main" className="flex flex-1 flex-col">
        <SidebarShell title="Dashboard" items={dashboardNav} />
      </main>
    </div>
  );
}