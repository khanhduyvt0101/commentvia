import { Plus } from "lucide-react";
import { Link } from "react-router";
import emptyInboxUrl from "@/assets/empty-inbox.avif";
import { cn } from "@/lib/utils";

/** Empty state (spec §5.8): the inbox illustration, one sentence, one action. */
export function EmptyState({
	title,
	body,
	actionLabel,
	actionTo,
	className,
}: {
	title: string;
	body?: string;
	actionLabel?: string;
	actionTo?: string;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"flex flex-col items-center gap-3 px-6 py-10 text-center",
				className,
			)}
		>
			<img
				alt=""
				className="size-40 object-contain sm:size-[240px]"
				decoding="async"
				height={240}
				src={emptyInboxUrl}
				width={240}
			/>
			<p className="max-w-sm text-base font-semibold text-ink">{title}</p>
			{body ? <p className="max-w-sm text-sm text-ink-muted">{body}</p> : null}
			{actionLabel && actionTo ? (
				<Link
					className="mt-2 inline-flex h-11 items-center gap-2 rounded-xl bg-brand-fill px-5 text-sm font-semibold text-on-accent transition-transform duration-[var(--d-fast)] active:scale-[0.98]"
					to={actionTo}
					viewTransition
				>
					<Plus aria-hidden className="size-4" />
					{actionLabel}
				</Link>
			) : null}
		</div>
	);
}
