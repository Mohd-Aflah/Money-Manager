import { QueryClient } from "@tanstack/react-query";
import { getAuthHeaders } from "./api";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

// Patch the global fetch used by ../api-client
// so every request includes the auth token
const originalFetch = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  const headers = new Headers(init.headers);
  const authHeaders = getAuthHeaders();
  for (const [k, v] of Object.entries(authHeaders)) {
    headers.set(k, v);
  }
  return originalFetch(input, { ...init, headers });
};
