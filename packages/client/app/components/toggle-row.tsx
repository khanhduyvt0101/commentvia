import { useId } from "react";
import { ProBadge } from "@/components/pro-badge";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

/**
 * A labelled switch row (44 px hit area, §7). `locked`: Pro-only on a Free plan; the switch still looks off and the
 * click goes to `onLockedClick` (the upgrade prompt) instead of toggling.
 */
export function ToggleRow({
	label,
	description,
	checked,
	onChange,
	disabled,
	pro,
	locked,
	onLockedClick,
	note,
}: {
	label: string;
	description?: string;
	checked: boolean;
	onChange: (value: boolean) => void;
	disabled?: boolean;
	pro?: boolean;
	locked?: boolean;
	onLockedClick?: () => void;
	note?: string;
}) {
	const id = useId();
	const on = checked && !locked;
	return (
		<div className="flex items-start justify-between gap-4 py-2">
			<div className="grid min-w-0 gap-1">
				<label
					className={cn(
						"flex flex-wrap items-center gap-2 text-sm font-medium",
						tk.ink,
						disabled && "opacity-60",
					)}
					htmlFor={id}
				>
					{label}
					{pro ? <ProBadge /> : null}
				</label>
				{description ? (
					<p className={cn("text-[13px] leading-5", tk.muted)}>{description}</p>
				) : null}
				{note ? (
					<p className={cn("text-[13px] leading-5", tk.heldInk)}>{note}</p>
				) : null}
			</div>
			<button
				aria-checked={on}
				aria-haspopup={locked ? "dialog" : undefined}
				className={cn(
					"relative -my-1 grid h-11 w-14 shrink-0 place-items-center rounded-full disabled:cursor-not-allowed disabled:opacity-50",
					tk.focus,
				)}
				disabled={disabled}
				id={id}
				onClick={() => (locked ? onLockedClick?.() : onChange(!checked))}
				role="switch"
				type="button"
			>
				<span
					className={cn(
						"h-7 w-12 rounded-full transition-colors duration-[var(--d-fast,160ms)]",
						on ? "bg-brand-fill" : tk.queued,
					)}
				/>
				<span
					aria-hidden
					className={cn(
						"absolute top-1/2 size-5 -translate-y-1/2 rounded-full bg-white shadow transition-[inset-inline-start] duration-[var(--d-fast,160ms)] ease-[var(--ease-pop,cubic-bezier(.3,1.4,.5,1))]",
						on ? "start-[30px]" : "start-[10px]",
					)}
				/>
			</button>
		</div>
	);
}
