import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

const STEP_PX = 36;

/**
 * Onboarding progress (spec §5.1): 4 dots; the relay dot travels along the line to the current step and the dots it
 * passed stay filled. Reduced motion: the duration tokens are 0.01ms, so it jumps.
 */
export function ProgressDots({
	index,
	total,
}: {
	index: number;
	total: number;
}) {
	const { t } = useTranslation();
	return (
		<div
			aria-label={t("onboarding.progress", { n: index + 1, total })}
			className="relative flex items-center"
			role="img"
			style={{ width: (total - 1) * STEP_PX + 10 }}
		>
			<span
				aria-hidden
				className="absolute inset-x-[5px] top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-line"
			/>
			<span
				aria-hidden
				className="absolute start-[5px] top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-brand-fill transition-[width] duration-[var(--d-travel)] ease-[var(--ease-in-out)]"
				style={{ width: index * STEP_PX }}
			/>
			{Array.from({ length: total }, (_, dot) => (
				<span
					aria-hidden
					className={cn(
						"absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full transition-colors delay-[var(--d-base)] duration-[var(--d-fast)]",
						dot <= index ? "bg-brand-fill" : "bg-line",
					)}
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed list of step dots.
					key={dot}
					style={{ insetInlineStart: dot * STEP_PX }}
				/>
			))}
			<span
				aria-hidden
				className="cv-relay-dot absolute top-1/2 size-4 -translate-y-1/2 rounded-full border-[3px] border-raised bg-brand-fill shadow-[0_0_0_4px_var(--accent-soft)] transition-[inset-inline-start] duration-[var(--d-travel)] ease-[var(--ease-in-out)]"
				style={{ insetInlineStart: index * STEP_PX - 3 }}
			/>
		</div>
	);
}
