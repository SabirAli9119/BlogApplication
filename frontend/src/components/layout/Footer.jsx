import { Link } from "react-router-dom";
import { APP_NAME } from "@/config/app";

const YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="border-t bg-zinc-50">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-zinc-500 sm:flex-row lg:px-6">
        <p>
          © {YEAR} {APP_NAME}. All rights reserved.
        </p>
        <nav aria-label="Footer" className="flex gap-4">
          <Link to="/" className="hover:text-zinc-900">Home</Link>
          <Link to="/search" className="hover:text-zinc-900">Explore</Link>
        </nav>
      </div>
    </footer>
  );
}