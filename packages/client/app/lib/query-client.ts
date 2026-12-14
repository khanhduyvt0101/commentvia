import { QueryClient } from "@tanstack/react-query";

/** One client for the app. Errors are shown inline by each view (spec §5.8), so queries retry once only. */
export const createQueryClient = () =>
	new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: 5_000,
				retry: 1,
				refetchOnWindowFocus: true,
			},
			mutations: { retry: 0 },
		},
	});
