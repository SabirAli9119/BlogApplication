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
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <RealtimeBridge />
          <ErrorBoundary>
            <AppRoutes />
          </ErrorBoundary>
          <Toaster richColors closeButton position="top-right" />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
