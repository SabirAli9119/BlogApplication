import SkipLink from "@/components/layout/SkipLink";
import Header from "@/components/layout/Header";
import SidebarShell from "@/components/layout/SidebarShell";
import { adminNav } from "@/config/navigation";
import { useAdminAccess } from "@/queries/admin";

export default function AdminLayout() {
  const { can, isLoading } = useAdminAccess();
  // show everything until the permissions arrive, then only what this admin may use
  const items = adminNav.filter((item) => isLoading || !item.permission || can(item.permission));

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <Header />
      <p className="bg-zinc-900 px-4 py-1.5 text-center text-xs text-zinc-100">
        Admin area. Every action here is recorded in the audit log.
      </p>
      <main id="main" className="flex flex-1 flex-col">
        <SidebarShell title="Admin" items={items} />
      </main>
    </div>
  );
}