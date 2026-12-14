import { useQueryClient } from "@tanstack/react-query";
import { CircleCheck, MailCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	CHECKOUT_POLL_MS,
	CHECKOUT_TIMEOUT_MS,
	checkoutPollState,
} from "@/lib/plan-sheet";
import { queryKeys, usePlan } from "@/lib/queries";
import { relayIntoPlanPill } from "@/lib/relay";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

const RING = 2 * Math.PI * 26;

/**
 * Back from checkout (`/plan?checkout=done`, spec §5.7): a progress ring while `plan.get` is polled every 2 s for up
 * to 30 s. Pro by subscription -> success (the relay dot travels into the plan pill); timeout -> "We'll email you".
 */
export function CheckoutReturn({ onDone }: { onDone: () => void }) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const plan = usePlan();
	const started = useRef(Date.now());
	const [elapsed, setElapsed] = useState(0);
	const anchor = useRef<HTMLDivElement>(null);
	const relayed = useRef(false);
	const state = checkoutPollState(plan.data?.entitlements, elapsed);

	useEffect(() => {
		if (state !== "waiting") return;
		const timer = window.setInterval(() => {
			setElapsed(Date.now() - started.current);
			void plan.refetch();
		}, CHECKOUT_POLL_MS);
		return () => window.clearInterval(timer);
	}, [state, plan.refetch]);

	useEffect(() => {
		if (state !== "active" || relayed.current) return;
		relayed.current = true;
		void queryClient.invalidateQueries({ queryKey: queryKeys.account });
		relayIntoPlanPill(anchor.current);
	}, [state, queryClient]);

	if (state === "timeout") {
		return (
			<div
				className="grid justify-items-center gap-3 py-6 text-center"
				role="status"
			>
				<MailCheck aria-hidden className={cn("size-10", tk.accentText)} />
				<h2 className="text-xl font-[680] tracking-[-0.02em] text-ink">
					{t("upgradeSheet.timeout.title")}
				</h2>
				<p className="max-w-sm text-sm leading-6 text-ink-muted">
					{t("upgradeSheet.timeout.body")}
				</p>
				<DoneButton label={t("upgradeSheet.close")} onClick={onDone} />
			</div>
		);
	}

	const progress =
		state === "active" ? 1 : Math.min(1, elapsed / CHECKOUT_TIMEOUT_MS);
	return (
		<div
			className="grid justify-items-center gap-3 py-6 text-center"
			role="status"
		>
			<div className="grid size-16 place-items-center" ref={anchor}>
				{state === "active" ? (
					<CircleCheck aria-hidden className="size-14 text-ok-ink" />
				) : (
					<svg aria-hidden className="size-16 -rotate-90" viewBox="0 0 64 64">
						<circle
							className="stroke-line"
							cx="32"
							cy="32"
							fill="none"
							r="26"
							strokeWidth="6"
						/>
						<circle
							className="stroke-brand transition-[stroke-dashoffset] duration-[var(--d-slow)]"
							cx="32"
							cy="32"
							fill="none"
							r="26"
							strokeDasharray={RING}
							strokeDashoffset={RING * (1 - Math.max(0.06, progress))}
							strokeLinecap="round"
							strokeWidth="6"
						/>
					</svg>
				)}
			</div>
			<h2 className="text-xl font-[680] tracking-[-0.02em] text-ink">
				{state === "active"
					? t("upgradeSheet.done.title")
					: t("upgradeSheet.waiting.title")}
			</h2>
			<p className="max-w-sm text-sm leading-6 text-ink-muted">
				{state === "active"
					? t("upgradeSheet.done.body")
					: t("upgradeSheet.waiting.body")}
			</p>
			{state === "active" ? (
				<DoneButton label={t("upgradeSheet.done.cta")} onClick={onDone} />
			) : null}
		</div>
	);
}

function DoneButton({
	label,
	onClick,
}: {
	label: string;
	onClick: () => void;
}) {
	return (
		<button
			className={cn(
				"mt-2 inline-flex h-12 min-w-40 items-center justify-center rounded-[12px] px-5 text-sm font-semibold",
				tk.accentFill,
				tk.focus,
			)}
			onClick={onClick}
			type="button"
		>
			{label}
		</button>
	);
}
