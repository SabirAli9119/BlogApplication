import SkipLink from "@/components/layout/SkipLink";
import Header from "@/components/layout/Header";
import SidebarShell from "@/components/layout/SidebarShell";
import { adminNav } from "@/config/navigation";

export default function AdminLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <Header />
      <p className="bg-zinc-900 px-4 py-1.5 text-center text-xs text-zinc-100">
        Admin area. Every action here is recorded in the audit log.
      </p>
      <main id="main" className="flex flex-1 flex-col">
        <SidebarShell title="Admin" items={adminNav} />
      </main>
    </div>
  );
}