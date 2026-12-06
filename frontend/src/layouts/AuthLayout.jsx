import { Link, Outlet } from "react-router-dom";
import { APP_NAME } from "@/config/app";

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-10">
      <Link to="/" className="mb-6 font-serif text-3xl font-bold tracking-tight">
        {APP_NAME}
      </Link>
      <main className="w-full max-w-md rounded-2xl border bg-white p-6 shadow-sm sm:p-8">
        <Outlet />
      </main>
      <Link to="/" className="mt-6 text-sm text-zinc-500 hover:underline">
        ← Back to home
      </Link>
    </div>
  );
}