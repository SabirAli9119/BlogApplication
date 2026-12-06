import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import Avatar from "@/components/ui/Avatar";
import { displayName } from "@/lib/user";

function MenuLink({ to, onClick, children }) {
  return (
    <Link to={to} onClick={onClick} className="block rounded-lg px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100">
      {children}
    </Link>
  );
}

export default function UserMenu() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  // close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  const handleLogout = async () => {
    close();
    await logout();
    toast.success("You have been logged out.");
    navigate("/");
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="user-menu"
        aria-label={`Account menu for ${displayName(user)}`}
        className="flex items-center gap-1 rounded-full p-0.5 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-brand-600"
      >
        <Avatar user={user} size="sm" />
        <ChevronDown aria-hidden="true" className="mr-1 size-4 text-zinc-500" />
      </button>

      {open && (
        <div id="user-menu" className="absolute right-0 z-50 mt-2 w-56 rounded-xl border bg-white p-1 shadow-lg">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-medium">{displayName(user)}</p>
            <p className="truncate text-xs text-zinc-500">@{user.username}</p>
          </div>
          <hr className="my-1" />
          <MenuLink to="/dashboard" onClick={close}>Dashboard</MenuLink>
          <MenuLink to="/dashboard/articles" onClick={close}>My articles</MenuLink>
          <MenuLink to="/dashboard/bookmarks" onClick={close}>Bookmarks</MenuLink>
          <MenuLink to="/dashboard/settings" onClick={close}>Settings</MenuLink>
          {isAdmin && <MenuLink to="/admin" onClick={close}>Admin area</MenuLink>}
          <hr className="my-1" />
          <button
            type="button"
            onClick={handleLogout}
            className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}