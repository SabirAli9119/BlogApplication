import { Outlet } from "react-router-dom";

import SkipLink from "@/components/layout/SkipLink";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { cx } from "@/lib/utils";

/* --------------------------------- Layout --------------------------------- */

export default function PublicLayout() {
  return (
    <div
      className={cx(
        "flex min-h-screen w-full flex-col overflow-x-hidden",
        "bg-white text-stone-900",
        "dark:bg-stone-950 dark:text-stone-100"
      )}
    >
      <SkipLink />

      {/* Main application header */}
      <Header />

      {/* Page content */}
      <main
        id="main"
        aria-label="Main content"
        className="flex min-h-0 w-full flex-1 flex-col"
      >
        <Outlet />
      </main>

      {/* Site footer */}
      <Footer />
    </div>
  );
}