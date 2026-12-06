import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // retry only when the server is unreachable or broken, never for 4xx answers
      retry: (failureCount, error) =>
        (error?.status === 0 || error?.status >= 500) && failureCount < 2,
    },
    mutations: { retry: false },
  },
});