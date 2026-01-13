import { QueryClient } from "@tanstack/react-query";

// Configure QueryClient with aggressive caching
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 60 * 1000, // 10 minutes: data is considered fresh for 10 min
      gcTime: 24 * 60 * 60 * 1000, // 24 hours: data stays in cache for 24 hours
      retry: 1,
      refetchOnWindowFocus: false, // Prevent refetching when switching back to app
    },
  },
});
