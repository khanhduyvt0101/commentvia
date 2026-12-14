import type { TrailDetail } from "@commentvia/api-client";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsDesktop } from "@/lib/media";
import { useTrailRow } from "@/lib/queries";
import { dynKey } from "@/lib/i18n-keys";
import { cn } from "@/lib/utils";
import { StatusChip } from "./status-chip";
import { HighlightedComment, useStatusDetail } from "./trail-row";

type Step = {
	key: string;
	at: string | null;
	note?: string | null;
	done: boolean;
};

const ENDING = new Set(["held", "failed", "skipped", "expired"]);

const buildSteps = (
	detail: TrailDetail,
	t: (key: string) => string,
): Step[] => {
	const { timeline, match, row } = detail;
	const steps: Step[] = [
		{
			key: "commented",
			at: timeline.commentedAt,
			done: Boolean(timeline.commentedAt),
		},
		{ key: "received", at: timeline.receivedAt, done: true },
		{
			key: "matched",
			at: timeline.receivedAt,
			done: Boolean(match),
			note: match
				? `${t(dynKey(`trail.sheet.kind.${match.kind}`))} · “${match.keyword}”`
				: null,
		},
		{ key: "queued", at: timeline.queuedAt, done: Boolean(timeline.queuedAt) },
		{ key: "sent", at: timeline.sentAt, done: Boolean(timeline.sentAt) },
		{ key: "opened", at: timeline.openedAt, done: Boolean(timeline.openedAt) },
	];
	if (!timeline.commentedAt) steps.shift();
	if (ENDING.has(row.status)) {
		// Stop the timeline where the comment stopped; the status step says why.
		const reached = steps.filter((step) => step.done);
		return [...reached, { key: `end.${row.status}`, at: null, done: true }];
	}
	return steps;
};

function Timeline({ detail, locale }: { detail: TrailDetail; locale: string }) {
	const { t } = useTranslation();
	const ending = useStatusDetail(detail.row);
	const steps = buildSteps(detail, (key) => t(dynKey(key)));
	const time = new Intl.DateTimeFormat(locale, {
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});

	return (
		<ol className="relative flex flex-col gap-0 ps-1">
			{steps.map((step, index) => {
				const isEnd = step.key.startsWith("end.");
				return (
					<li className="relative flex gap-3 pb-5 last:pb-0" key={step.key}>
						{index < steps.length - 1 ? (
							<span
								aria-hidden
								className={cn(
									"absolute start-[7px] top-4 bottom-0 w-px",
									steps[index + 1]?.done ? "bg-ok" : "bg-line",
								)}
							/>
						) : null}
						<span
							aria-hidden
							className={cn(
								"relative z-10 mt-0.5 size-[15px] shrink-0 rounded-full border-2",
								step.done && !isEnd
									? "border-ok bg-ok"
									: "border-line bg-raised",
								isEnd && "border-ink-muted bg-raised",
							)}
						/>
						<div className="flex min-w-0 flex-1 flex-col gap-0.5">
							<div className="flex items-baseline justify-between gap-3">
								<span
									className={cn(
										"text-sm font-medium",
										step.done ? "text-ink" : "text-ink-muted",
									)}
								>
									{isEnd ? (
										<StatusChip status={detail.row.status} />
									) : (
										t(dynKey(`trail.sheet.step.${step.key}`))
									)}
								</span>
								<span className="cv-num shrink-0 text-xs text-ink-muted">
									{step.at && step.done
										? time.format(new Date(step.at))
										: step.done
											? ""
											: t("trail.sheet.notYet")}
								</span>
							</div>
							{step.note ? (
								<span className="text-xs text-ink-muted">{step.note}</span>
							) : null}
							{isEnd && ending ? (
								<span className="text-xs text-ink-muted">{ending}</span>
							) : null}
						</div>
					</li>
				);
			})}
		</ol>
	);
}

/** Row detail (spec §5.3): bottom sheet on phones, side panel on desktop, with the mini timeline from `trail.get`. */
export function TrailSheet({
	id,
	onClose,
	locale,
}: {
	id: string | null;
	onClose: () => void;
	locale: string;
}) {
	const { t } = useTranslation();
	const desktop = useIsDesktop();
	const { data, isLoading, isError, refetch } = useTrailRow(id);
	const row = data?.row;
	const titleRef = useRef<HTMLHeadingElement>(null);

	return (
		<Sheet
			onOpenChange={(open) => (open ? undefined : onClose())}
			open={Boolean(id)}
		>
			<SheetContent
				className={cn(
					"gap-0 border-line bg-raised p-0",
					desktop
						? "w-[420px] sm:max-w-[420px]"
						: "max-h-[85dvh] rounded-t-[28px] pb-[env(safe-area-inset-bottom)]",
				)}
				// Focus the heading, not the close button: the button's ring on open read as a stray outline.
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					titleRef.current?.focus();
				}}
				side={desktop ? "right" : "bottom"}
			>
				{!desktop ? (
					<span
						aria-hidden
						className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line"
					/>
				) : null}
				<SheetHeader className="gap-1 border-b border-line p-5">
					<SheetTitle
						className="text-lg font-semibold text-ink outline-none"
						ref={titleRef}
						tabIndex={-1}
					>
						{row?.handle ? `@${row.handle}` : t("trail.sheet.title")}
					</SheetTitle>
					<SheetDescription className="text-ink-muted">
						{row?.ruleName ?? t("trail.sheet.description")}
					</SheetDescription>
				</SheetHeader>
				<div className="flex flex-col gap-5 overflow-y-auto p-5">
					{isError ? (
						<p className="text-sm text-fail-ink">
							{t("common.loadError")}{" "}
							<button
								className="font-semibold text-brand underline"
								onClick={() => void refetch()}
								type="button"
							>
								{t("common.tryAgain")}
							</button>
						</p>
					) : isLoading || !data ? (
						<div className="flex flex-col gap-3">
							<Skeleton className="h-14 w-full" />
							<Skeleton className="h-4 w-2/3" />
							<Skeleton className="h-4 w-1/2" />
						</div>
					) : row?.locked ? (
						<p className="text-sm text-ink-muted">{t("trail.lockedShort")}</p>
					) : (
						<>
							<div className="rounded-2xl bg-paper p-4 text-sm leading-6 text-ink ring-1 ring-line">
								<HighlightedComment
									span={data.match}
									text={row?.comment ?? ""}
								/>
							</div>
							<Timeline detail={data} locale={locale} />
							{row?.reply &&
							(row.status === "sent" ||
								row.status === "opened" ||
								row.status === "delivered") ? (
								<div className="flex flex-col gap-1.5">
									<span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
										{t("trail.sheet.dm")}
									</span>
									<p className="max-w-[85%] self-end rounded-2xl rounded-ee-md bg-brand-fill px-4 py-2.5 text-sm text-on-accent">
										{row.reply}
									</p>
								</div>
							) : null}
						</>
					)}
				</div>
			</SheetContent>
		</Sheet>
	);
}
