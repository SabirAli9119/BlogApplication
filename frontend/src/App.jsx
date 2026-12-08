// src/App.jsx
import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";

import { queryClient } from "@/lib/queryClient";
import AuthProvider from "@/context/AuthProvider";
import ErrorBoundary from "@/components/feedback/ErrorBoundary";
import AppRoutes from "@/routes/AppRoutes";
import RealtimeBridge from "@/components/notifications/RealtimeBridge";

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <RealtimeBridge />
            <AppRoutes />
            <Toaster
              richColors
              closeButton
              position="top-right"
              toastOptions={{
                duration: 4000,
                classNames: {
                  toast:
                    "!rounded-xl !border-stone-200 !shadow-lg dark:!border-stone-800 dark:!bg-stone-900 dark:!text-stone-100",
                  title: "!font-semibold",
                  description:
                    "!text-stone-600 dark:!text-stone-400",
                  actionButton:
                    "!bg-emerald-600 !text-white hover:!bg-emerald-700 dark:!bg-emerald-500 dark:hover:!bg-emerald-600",
                  cancelButton:
                    "!bg-stone-100 !text-stone-700 hover:!bg-stone-200 dark:!bg-stone-800 dark:!text-stone-300",
                  success:
                    "!border-emerald-200 !bg-emerald-50 dark:!border-emerald-500/25 dark:!bg-emerald-500/10",
                  error:
                    "!border-rose-200 !bg-rose-50 dark:!border-rose-500/25 dark:!bg-rose-500/10",
                  warning:
                    "!border-amber-200 !bg-amber-50 dark:!border-amber-500/25 dark:!bg-amber-500/10",
                  info: "!border-sky-200 !bg-sky-50 dark:!border-sky-500/25 dark:!bg-sky-500/10",
                },
              }}
            />
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}