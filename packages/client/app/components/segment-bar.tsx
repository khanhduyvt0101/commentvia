import { useTranslation } from "react-i18next";
import { dynKey } from "@/lib/i18n-keys";
import type { Segment, SegmentKey } from "@/lib/format";
import { cn } from "@/lib/utils";
import { statusIcons } from "./status-chip";

const segmentFill: Record<SegmentKey, string> = {
	sent: "bg-ok",
	opened: "bg-ok-opened",
	held: "bg-held",
	queued: "bg-queued",
	failed: "bg-fail-ink",
	other: "bg-line",
};

const segmentIcon = {
	sent: statusIcons.CircleCheck,
	opened: statusIcons.MailOpen,
	held: statusIcons.Hourglass,
	queued: statusIcons.Clock,
	failed: statusIcons.CircleX,
	other: statusIcons.CircleSlash,
} as const;

const segmentInk: Record<SegmentKey, string> = {
	sent: "text-ok-ink",
	opened: "text-ok-ink",
	held: "text-held-ink",
	queued: "text-ink-muted",
	failed: "text-fail-ink",
	other: "text-ink-muted",
};

/**
 * One bar split by outcome (spec §5.2) + a legend of icon + label + number. The bar is decorative (aria-hidden);
 * the legend carries the numbers as text.
 */
export function SegmentBar({
	segments,
	format,
}: {
	segments: Segment[];
	format: (value: number) => string;
}) {
	const { t } = useTranslation();

	return (
		<div className="flex flex-col gap-3">
			<div
				aria-hidden
				className="flex h-3.5 w-full gap-[3px] overflow-hidden rounded-full bg-line/60"
			>
				{segments.map((segment) => (
					<span
						className={cn(
							"h-full rounded-[3px] transition-[flex-grow] duration-[var(--d-slow)] ease-[var(--ease-out)] first:rounded-s-full last:rounded-e-full",
							segmentFill[segment.key],
						)}
						key={segment.key}
						style={{ flexGrow: segment.percent, flexBasis: 0, minWidth: 4 }}
					/>
				))}
			</div>
			<ul className="flex flex-wrap gap-x-3 gap-y-2 text-[13px] sm:gap-x-5 sm:text-sm">
				{segments.map((segment) => {
					const Icon = segmentIcon[segment.key];
					return (
						<li className="flex items-center gap-1.5" key={segment.key}>
							<span
								aria-hidden
								className={cn(
									"size-2.5 rounded-full",
									segmentFill[segment.key],
								)}
							/>
							<Icon
								aria-hidden
								className={cn("size-4", segmentInk[segment.key])}
								strokeWidth={1.75}
							/>
							<span className="text-ink-muted">
								{t(dynKey(`segment.${segment.key}`))}
							</span>
							<span className="cv-num font-semibold text-ink">
								{format(segment.value)}
							</span>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
