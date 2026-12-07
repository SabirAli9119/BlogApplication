import { Link, Outlet } from "react-router-dom";
import SkipLink from "@/components/layout/SkipLink";
import UserMenu from "@/components/layout/UserMenu";
import { useAuth } from "@/hooks/useAuth";
import { APP_NAME } from "@/config/app";

export default function EditorLayout() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50">
      <SkipLink />
      <header className="sticky top-0 z-30 border-b bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="font-serif text-xl font-bold tracking-tight">
            {APP_NAME}
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/dashboard/articles" className="text-sm text-zinc-600 hover:text-zinc-900">
              My articles
            </Link>
            {user && <UserMenu />}
          </div>
        </div>
      </header>
      <main id="main" className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}