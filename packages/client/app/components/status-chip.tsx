import {
	CircleAlert,
	CircleCheck,
	CircleSlash,
	CircleX,
	Clock,
	Hourglass,
	type LucideIcon,
	MailOpen,
	TimerOff,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	type StatusIcon as StatusIconName,
	type StatusTone,
	statusMeta,
} from "@/lib/format";
import { dynKey } from "@/lib/i18n-keys";
import { cn } from "@/lib/utils";

export const statusIcons: Record<StatusIconName, LucideIcon> = {
	CircleAlert,
	CircleCheck,
	CircleSlash,
	CircleX,
	Clock,
	Hourglass,
	MailOpen,
	TimerOff,
};

/** Text + soft background per tone. Fills never carry their own shade as text (spec §2.1). */
export const toneClass: Record<StatusTone, string> = {
	ok: "text-ok-ink bg-ok/12",
	okStrong: "text-ok-ink bg-ok/20",
	held: "text-held-ink bg-held/18",
	queued: "text-ink-muted bg-queued/60",
	fail: "text-fail-ink bg-fail-ink/10",
	muted: "text-ink-muted bg-line/70",
};

export const toneDot: Record<StatusTone, string> = {
	ok: "bg-ok",
	okStrong: "bg-ok-ink",
	held: "bg-held",
	queued: "bg-queued",
	fail: "bg-fail-ink",
	muted: "bg-ink-muted",
};

/** Status chip: icon + label + colour, never colour alone. */
export function StatusChip({
	status,
	className,
	compact = false,
}: {
	status: string;
	className?: string;
	/** Phone rows: icon only with the label for screen readers. */
	compact?: boolean;
}) {
	const { t } = useTranslation();
	const meta = statusMeta(status);
	const Icon = statusIcons[meta.icon];
	const label = t(dynKey(meta.labelKey));

	return (
		<span
			className={cn(
				"inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold",
				toneClass[meta.tone],
				compact && "w-7 justify-center px-0",
				className,
			)}
			title={compact ? label : undefined}
		>
			<Icon aria-hidden className="cv-status-icon size-3.5" strokeWidth={2} />
			<span className={cn(compact && "sr-only")}>{label}</span>
		</span>
	);
}
