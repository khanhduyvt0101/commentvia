import { appErrorOf, type MediaItem } from "@commentvia/api-client";
import { Check, Plug, RotateCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { ToggleRow } from "@/components/toggle-row";
import { useRecentMedia } from "@/lib/queries";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

function ConnectFirst({ expired }: { expired?: boolean }) {
	const { t } = useTranslation();
	return (
		<div
			className={cn(
				"grid gap-3 rounded-[16px] border border-dashed p-4",
				tk.line,
				tk.paper,
			)}
			role="status"
		>
			<p
				className={cn("flex items-center gap-2 text-sm font-semibold", tk.ink)}
			>
				<Plug aria-hidden className={cn("size-4", tk.accentText)} />
				{expired
					? t("editor.where.expiredTitle")
					: t("editor.where.connectTitle")}
			</p>
			<p className={cn("text-sm leading-6", tk.muted)}>
				{expired
					? t("editor.where.expiredBody")
					: t("editor.where.connectBody")}
			</p>
			<Link
				className={cn(
					"inline-flex h-11 w-fit items-center rounded-[12px] px-4 text-sm font-semibold",
					tk.accentFill,
					tk.focus,
				)}
				to="/connections"
				viewTransition
			>
				{expired ? t("editor.where.reconnect") : t("editor.where.connect")}
			</Link>
		</div>
	);
}

/**
 * "Where" (§5.5): the account's recent posts/Reels in a 3-column grid from `media.recent`, or "Next post" (Pro).
 * Without a connected Instagram account the grid is replaced by a "Connect Instagram first" card.
 */
export function PostPicker({
	mediaId,
	nextPost,
	onSelect,
	onNextPost,
	nextPostLocked,
	onLocked,
	invalid,
}: {
	mediaId: string | null;
	nextPost: boolean;
	onSelect: (item: MediaItem) => void;
	onNextPost: (value: boolean) => void;
	nextPostLocked: boolean;
	onLocked: () => void;
	invalid?: boolean;
}) {
	const { t } = useTranslation();
	const media = useRecentMedia();
	const code = appErrorOf(media.error)?.code;

	let body: React.ReactNode;
	if (media.isPending) {
		body = (
			<div aria-busy className="grid grid-cols-3 gap-2">
				{[0, 1, 2, 3, 4, 5].map((n) => (
					<span
						className={cn(
							"aspect-square animate-pulse rounded-[12px] motion-reduce:animate-none",
							tk.queued,
						)}
						key={n}
					/>
				))}
			</div>
		);
	} else if (code === "not_connected" || code === "connection_expired") {
		body = <ConnectFirst expired={code === "connection_expired"} />;
	} else if (media.isError) {
		body = (
			<div
				className={cn(
					"flex items-center justify-between gap-3 text-sm",
					tk.failInk,
				)}
				role="alert"
			>
				{t("editor.where.error")}
				<button
					className={cn(
						"inline-flex h-11 items-center gap-1 rounded-[12px] border px-3",
						tk.line,
						tk.ink,
						tk.focus,
					)}
					onClick={() => media.refetch()}
					type="button"
				>
					<RotateCw aria-hidden className="size-4" />
					{t("editor.where.retry")}
				</button>
			</div>
		);
	} else if (media.data.items.length === 0) {
		body = (
			<p className={cn("text-sm", tk.muted)}>{t("editor.where.noPosts")}</p>
		);
	} else {
		body = (
			<div
				aria-label={t("editor.where.gridLabel", {
					username: media.data.username,
				})}
				className={cn("grid grid-cols-3 gap-2", nextPost && "opacity-40")}
				role="radiogroup"
			>
				{media.data.items.map((item) => {
					const selected = !nextPost && item.id === mediaId;
					const image = item.thumbnailUrl ?? item.mediaUrl;
					return (
						<button
							aria-checked={selected}
							aria-label={item.caption || t("editor.where.untitled")}
							className={cn(
								"relative aspect-square overflow-hidden rounded-[12px] border",
								tk.line,
								tk.focus,
								selected &&
									"ring-2 ring-brand ring-offset-2 ring-offset-raised",
							)}
							key={item.id}
							onClick={() => onSelect(item)}
							role="radio"
							type="button"
						>
							{image ? (
								<img
									alt=""
									className="size-full object-cover"
									loading="lazy"
									src={image}
								/>
							) : (
								<span
									className={cn(
										"block size-full p-2 text-start text-xs",
										tk.paper,
										tk.muted,
									)}
								>
									{item.caption || item.mediaType}
								</span>
							)}
							{selected ? (
								<span
									className={cn(
										"absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full",
										tk.accentFill,
									)}
								>
									<Check aria-hidden className="size-4" />
								</span>
							) : null}
						</button>
					);
				})}
			</div>
		);
	}

	return (
		<div className="grid gap-3">
			<div
				className={cn(
					"grid gap-3",
					invalid &&
						"rounded-[16px] outline outline-1 outline-offset-4 outline-fail-ink",
				)}
			>
				{body}
			</div>
			<ToggleRow
				checked={nextPost}
				description={t("editor.where.nextPostBody")}
				label={t("editor.where.nextPost")}
				locked={nextPostLocked}
				onChange={onNextPost}
				onLockedClick={onLocked}
				pro
			/>
		</div>
	);
}
