import type { TallyPayload } from "@commentvia/api-client";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDelta, type TallyRange, tallySegments } from "@/lib/format";
import { dynKey, tDyn } from "@/lib/i18n-keys";
import { cn } from "@/lib/utils";
import { DigitRoll } from "./digit-roll";
import { SegmentBar } from "./segment-bar";

const RANGES: TallyRange[] = ["today", "7d", "30d"];

/** Today / 7 days / 30 days, a radio group styled as a segmented pill. */
function RangeControl({
	value,
	onChange,
}: {
	value: TallyRange;
	onChange: (range: TallyRange) => void;
}) {
	const { t } = useTranslation();
	return (
		<div
			aria-label={t("home.tally.rangeLabel")}
			className="inline-flex rounded-full bg-paper p-1 ring-1 ring-line"
			role="radiogroup"
		>
			{RANGES.map((range) => (
				<button
					aria-checked={value === range}
					className={cn(
						"h-9 min-w-[4.5rem] rounded-full px-3 text-sm font-medium text-ink-muted transition-colors duration-[var(--d-fast)]",
						value === range && "bg-raised text-ink shadow-sm ring-1 ring-line",
					)}
					key={range}
					onClick={() => onChange(range)}
					role="radio"
					type="button"
				>
					{t(dynKey(`home.tally.range.${range}`))}
				</button>
			))}
		</div>
	);
}

/**
 * Home's tally (spec §5.2): comments matched in the range (digit roll), one segmented bar by outcome with a legend,
 * and the change vs the previous equal period only when the API returned one (never invented).
 */
export function TallyCard({
	range,
	onRangeChange,
	data,
	loading,
	error,
	onRetry,
	locale,
	paused = false,
	children,
}: {
	range: TallyRange;
	onRangeChange: (range: TallyRange) => void;
	data: TallyPayload | undefined;
	loading: boolean;
	error: boolean;
	onRetry: () => void;
	locale: string;
	/** DMs paused (Instagram connection broken): the numbers stay (they are history) but greyed (spec §5.8). */
	paused?: boolean;
	/** Slot under the bar (the free plan's usage meter). */
	children?: React.ReactNode;
}) {
	const { t } = useTranslation();
	const number = new Intl.NumberFormat(locale);
	const format = (value: number) => number.format(value);
	const counts = data?.counts;
	const segments = counts ? tallySegments(counts) : [];
	const delta = formatDelta(data?.delta?.matched, format);

	return (
		<section
			aria-labelledby="tally-title"
			className="cv-card flex flex-col gap-5 p-5 sm:p-7"
		>
			<div className="flex flex-wrap items-center justify-end gap-3">
				{/* The label beside the number says the same, so the heading is for screen readers only. */}
				<h2 className="sr-only" id="tally-title">
					{t("home.tally.title")}
				</h2>
				<RangeControl onChange={onRangeChange} value={range} />
			</div>

			{error && !data ? (
				<div className="flex flex-wrap items-center gap-3 text-sm text-fail-ink">
					{t("common.loadError")}
					<button
						className="font-semibold text-brand underline underline-offset-4"
						onClick={onRetry}
						type="button"
					>
						{t("common.tryAgain")}
					</button>
				</div>
			) : loading && !data ? (
				<div className="flex flex-col gap-4">
					<Skeleton className="h-16 w-44" />
					<Skeleton className="h-3.5 w-full rounded-full" />
					<Skeleton className="h-4 w-2/3" />
				</div>
			) : counts ? (
				<div
					className={cn(
						"flex flex-col gap-5 lg:grid lg:grid-cols-[auto_1px_minmax(0,1fr)] lg:items-center lg:gap-x-8",
						paused && "opacity-60 grayscale",
					)}
				>
					<div className="flex flex-wrap items-end gap-x-4 gap-y-1">
						<DigitRoll
							className="text-[clamp(3rem,9vw,4.75rem)] leading-none font-[760] tracking-[-0.035em] text-ink"
							locale={locale}
							value={counts.matched}
						/>
						<div className="flex flex-col pb-1.5">
							<span className="text-base font-medium text-ink">
								{t("home.tally.matched")}
							</span>
							{delta ? (
								<span className="cv-num text-sm text-ink-muted">
									{tDyn(t, `home.tally.delta.${range}`, { delta })}
								</span>
							) : null}
						</div>
					</div>
					<span aria-hidden className="hidden h-full bg-line lg:block" />
					{segments.length ? (
						<SegmentBar format={format} segments={segments} />
					) : (
						<p className="text-sm text-ink-muted">
							{t(dynKey(`home.tally.zero.${range}`))}
						</p>
					)}
				</div>
			) : null}
			{children}
		</section>
	);
}
