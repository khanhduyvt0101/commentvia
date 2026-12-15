/**
 * TanStack Query hooks, one per API procedure the app reads (design-spec §5). Every number on screen comes from
 * these; nothing is computed into existence. Live views (Home feed, Trail) poll every 10 s; TanStack pauses the
 * interval while the tab is hidden (`refetchIntervalInBackground` is false by default).
 */
import type {
	Rule,
	RuleListPayload,
	TallyPayload,
	TrailListPayload,
} from "@commentvia/api-client";
import { orpc } from "@commentvia/api-client/orpc";
import {
	keepPreviousData,
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { type TallyRange, utcOffsetMinutes } from "./format";

export const LIVE_REFETCH_MS = 10_000;

export type TrailFilter = {
	status?: TrailListPayload["items"][number]["status"][];
	ruleId?: string;
	handle?: string;
};

export const queryKeys = {
	account: ["account"] as const,
	plan: ["plan"] as const,
	connections: ["connections"] as const,
	ruleList: ["rule", "list"] as const,
	tally: (range: TallyRange) => ["tally", range] as const,
	trailFeed: (limit: number) => ["trail", "feed", limit] as const,
	trailList: (filter: TrailFilter) => ["trail", "list", filter] as const,
	trailRow: (id: string) => ["trail", "row", id] as const,
	rule: (id: string) => ["rule", "get", id] as const,
	media: ["media", "recent"] as const,
	readiness: ["platformReadiness"] as const,
};

export const useAccount = () =>
	useQuery({
		queryKey: queryKeys.account,
		queryFn: () => orpc.account.get(),
		staleTime: 30_000,
	});

export const usePlan = () =>
	useQuery({ queryKey: queryKeys.plan, queryFn: () => orpc.plan.get() });

export const useConnections = () =>
	useQuery({
		queryKey: queryKeys.connections,
		queryFn: () => orpc.connections.list(),
		staleTime: 30_000,
	});

/** Static app config (OAuth callbacks, legal URLs, Meta review status). */
export const useReadiness = () =>
	useQuery({
		queryKey: queryKeys.readiness,
		queryFn: () => orpc.platformReadiness(),
		staleTime: 5 * 60_000,
	});

/** The rule editor's rule (`/rules/:id`); no retry so a missing rule shows "not found" at once. */
export const useRule = (id: string | undefined) =>
	useQuery({
		queryKey: queryKeys.rule(id ?? ""),
		queryFn: () => orpc.rule.get({ id: id as string }),
		enabled: Boolean(id),
		retry: false,
	});

/**
 * The connected account's recent posts/Reels for the editor's post picker and the rule cards' thumbnails (errors carry
 * `not_connected` etc.). Instagram's image URLs expire, so they live only in this cache, never in the database.
 */
export const useRecentMedia = (enabled = true) =>
	useQuery({
		queryKey: queryKeys.media,
		queryFn: () => orpc.media.recent({ limit: 24 }),
		enabled,
		retry: false,
		staleTime: 60_000,
	});

/**
 * Post image per media id for the rule cards, joined client-side with `media.recent` (the same cache as the post
 * picker). Asks Instagram only when an account is connected and some rule targets a specific post; a rule whose post
 * is older than the recent window, or any error, simply gets no image (the card keeps its quiet tile).
 */
export const useRuleThumbnails = (mediaIds: (string | null)[]) => {
	const account = useAccount();
	const connected =
		account.data?.accounts.some((item) => item.status === "connected") ?? false;
	const wanted = mediaIds.some(Boolean);
	const media = useRecentMedia(connected && wanted);
	const map = new Map<string, string>();
	for (const item of media.data?.items ?? []) {
		const image = item.thumbnailUrl ?? item.mediaUrl;
		if (image) map.set(item.id, image);
	}
	return map;
};

export const useRuleList = () =>
	useQuery({
		queryKey: queryKeys.ruleList,
		queryFn: () => orpc.rule.list({ utcOffsetMinutes: utcOffsetMinutes() }),
	});

export const useTally = (range: TallyRange, live = true) =>
	useQuery<TallyPayload>({
		queryKey: queryKeys.tally(range),
		queryFn: () =>
			orpc.tally.get({ range, utcOffsetMinutes: utcOffsetMinutes() }),
		placeholderData: keepPreviousData,
		refetchInterval: live ? LIVE_REFETCH_MS : false,
	});

/** Home's live feed: the latest rows, polled. */
export const useTrailFeed = (limit = 20) =>
	useQuery({
		queryKey: queryKeys.trailFeed(limit),
		queryFn: () => orpc.trail.list({ limit, includeNoMatch: false }),
		refetchInterval: LIVE_REFETCH_MS,
	});

/** The Trail page: filtered, paged with a cursor, polled. */
export const useTrailList = (filter: TrailFilter) =>
	useInfiniteQuery({
		queryKey: queryKeys.trailList(filter),
		queryFn: ({ pageParam }) =>
			orpc.trail.list({
				...filter,
				status: filter.status?.length ? filter.status : undefined,
				handle: filter.handle || undefined,
				cursor: pageParam,
				limit: 30,
				includeNoMatch: false,
			}),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: (last) => last.nextCursor ?? undefined,
		placeholderData: keepPreviousData,
		refetchInterval: LIVE_REFETCH_MS,
	});

export const useTrailRow = (id: string | null) =>
	useQuery({
		queryKey: queryKeys.trailRow(id ?? ""),
		queryFn: () => orpc.trail.get({ id: id as string }),
		enabled: Boolean(id),
	});

/** Live toggle with an optimistic flip; the caller handles `rule_limit` (inline upgrade card). */
export const useSetRuleLive = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: { id: string; live: boolean }) =>
			orpc.rule.setLive(input),
		onMutate: async ({ id, live }) => {
			await queryClient.cancelQueries({ queryKey: queryKeys.ruleList });
			const previous = queryClient.getQueryData<RuleListPayload>(
				queryKeys.ruleList,
			);
			if (previous) {
				queryClient.setQueryData<RuleListPayload>(queryKeys.ruleList, {
					...previous,
					rules: previous.rules.map((rule) =>
						rule.id === id ? { ...rule, live } : rule,
					),
					liveCount: previous.liveCount + (live ? 1 : -1),
				});
			}
			return { previous };
		},
		onError: (_error, _input, context) => {
			if (context?.previous) {
				queryClient.setQueryData(queryKeys.ruleList, context.previous);
			}
		},
		onSuccess: (rule: Rule) => {
			queryClient.setQueryData<RuleListPayload>(queryKeys.ruleList, (old) =>
				old
					? {
							...old,
							rules: old.rules.map((item) =>
								item.id === rule.id ? rule : item,
							),
						}
					: old,
			);
		},
		onSettled: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.ruleList });
			void queryClient.invalidateQueries({ queryKey: ["tally"] });
		},
	});
};

/** Missed-comment scan (onboarding step 3): a dry-run count, nothing is sent. */
export const useScan = () =>
	useMutation({
		mutationFn: (keywords: string[]) => orpc.scan.run({ keywords }),
	});

/** Creates a rule and refreshes the lists that show it. */
export const useCreateRule = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: Parameters<typeof orpc.rule.create>[0]) =>
			orpc.rule.create(input),
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.ruleList });
			void queryClient.invalidateQueries({ queryKey: ["tally"] });
		},
	});
};

/** Secure checkout for a paid plan; returns the hosted checkout URL (opened in a new tab by the caller). */
export const useCheckout = () =>
	useMutation({
		mutationFn: (plan: "pro_monthly" | "pro_yearly" | "pro_founding_yearly") =>
			orpc.billing.checkout({ plan }),
	});

/** "Manage billing": the billing portal URL. */
export const usePortal = () =>
	useMutation({ mutationFn: () => orpc.billing.portal() });

export const useExportTrailCsv = () =>
	useMutation({
		mutationFn: (filter: TrailFilter) =>
			orpc.trail.exportCsv({
				status: filter.status?.length ? filter.status : undefined,
				ruleId: filter.ruleId,
				handle: filter.handle || undefined,
				includeNoMatch: false,
			}),
	});
