import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, PenLine, Search, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import Button from "@/components/ui/Button";
import UserMenu from "./UserMenu";
import NotificationBell from "@/components/notifications/NotificationBell";
import { APP_NAME } from "@/config/app";
import { cx } from "@/lib/utils";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/search", label: "Explore" },
];

const navClass = ({ isActive }) =>
  cx(
    "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
    isActive ? "bg-zinc-100 text-zinc-900" : "text-zinc-600 hover:text-zinc-900"
  );

function SearchForm({ inputId, className, onDone }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const submit = (event) => {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
    onDone?.();
  };

  return (
    <form role="search" onSubmit={submit} className={cx("relative", className)}>
      <label htmlFor={inputId} className="sr-only">Search articles</label>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search articles"
        className="h-10 w-full rounded-full bg-zinc-100 pl-9 pr-4 text-sm outline-none ring-brand-600 placeholder:text-zinc-500 focus:bg-white focus:ring-2"
      />
    </form>
  );
}

export default function Header() {
  const { user, isLoading } = useAuth();
  const [open, setOpen] = useState(false);
  const closeMenu = () => setOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 lg:px-6">
        <Link to="/" className="font-serif text-2xl font-bold tracking-tight">
          {APP_NAME}
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <SearchForm inputId="header-search" className="ml-auto hidden w-64 md:block lg:w-80" />

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {isLoading ? (
            <div aria-hidden="true" className="h-9 w-28 animate-pulse rounded-full bg-zinc-200" />
          ) : user ? (
            <>
              <Button as={Link} to="/write" variant="ghost" size="sm" className="hidden sm:inline-flex">
                <PenLine aria-hidden="true" className="size-4" />
                Write
              </Button>
              <NotificationBell />
              <UserMenu />
            </>
          ) : (
            <>
              <Button as={Link} to="/login" variant="ghost" size="sm">Log in</Button>
              <Button as={Link} to="/register" size="sm" className="hidden sm:inline-flex">Get started</Button>
            </>
          )}

          <button
            type="button"
            className="rounded-full p-2 text-zinc-700 hover:bg-zinc-100 md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t bg-white px-4 py-4 md:hidden">
          <SearchForm inputId="mobile-search" onDone={closeMenu} />
          <nav aria-label="Mobile" className="mt-3 flex flex-col gap-1">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={navClass} onClick={closeMenu}>
                {link.label}
              </NavLink>
            ))}
            {user && (
              <NavLink to="/write" className={navClass} onClick={closeMenu}>Write</NavLink>
            )}
            {!user && !isLoading && (
              <NavLink to="/register" className={navClass} onClick={closeMenu}>Get started</NavLink>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}