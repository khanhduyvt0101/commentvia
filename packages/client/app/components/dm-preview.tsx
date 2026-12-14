import { Link2, MessageCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { linkHost } from "@/lib/rule-form";
import { prefersReducedMotion, tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

export interface PreviewData {
	username: string;
	thumbnailUrl: string | null;
	caption: string;
	comment: string;
	variants: string[];
	variantIndex: number;
	dmMessage: string;
	dmLink: string;
	namePost: boolean;
	inboxAssist: boolean;
	followersOnly: boolean;
	brandingLine: boolean;
}

const Dot = ({ label }: { label: string }) => (
	<span
		aria-hidden
		className={cn(
			"grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold uppercase",
			tk.queued,
			tk.ink,
		)}
	>
		{label.slice(0, 1)}
	</span>
);

/**
 * Instagram-like (unbranded) phone preview (§5.5): the comment with the public reply under it, then the DM with the
 * link card (or the "Send me the link" button with Inbox Assist). Switching variants crossfades in 160 ms.
 */
export function DmPreview({
	data,
	onVariantChange,
}: {
	data: PreviewData;
	onVariantChange: (index: number) => void;
}) {
	const { t } = useTranslation();
	const replyRef = useRef<HTMLParagraphElement>(null);
	const reply = data.variants[data.variantIndex] ?? "";
	const host = linkHost(data.dmLink);
	const captionStart = data.caption.split(/\s+/).slice(0, 5).join(" ");
	const handle = data.username ? `@${data.username}` : t("preview.you");

	useEffect(() => {
		if (prefersReducedMotion() || !replyRef.current) return;
		replyRef.current.animate([{ opacity: 0 }, { opacity: 1 }], {
			duration: 160,
			easing: "cubic-bezier(.2,.8,.2,1)",
		});
	}, [data.variantIndex]);

	return (
		<figure className="grid justify-items-center gap-3">
			<div
				className={cn(
					"w-[300px] rounded-[28px] border-[10px] border-[#141218] shadow-[0_18px_40px_-18px_rgb(20_18_24/.35)] dark:border-[#2A2731]",
					tk.raised,
				)}
			>
				<div className="grid gap-3 overflow-hidden rounded-[18px] p-3 text-[13px] leading-5">
					<div className="flex items-center gap-2">
						{data.thumbnailUrl ? (
							<img
								alt=""
								className="size-10 rounded-[8px] object-cover"
								src={data.thumbnailUrl}
							/>
						) : (
							<span
								aria-hidden
								className="size-10 rounded-[8px] bg-[linear-gradient(135deg,#F5DDF7,#E8A317_140%)] dark:bg-[linear-gradient(135deg,#4A1D52,#8A5A00_140%)]"
							/>
						)}
						<div className="min-w-0">
							<p className={cn("truncate font-semibold", tk.ink)}>{handle}</p>
							<p className={cn("truncate text-xs", tk.muted)}>
								{captionStart || t("preview.post")}
							</p>
						</div>
					</div>

					<div className={cn("grid gap-2 border-t pt-3", tk.line)}>
						<div className="flex gap-2">
							<Dot label={t("preview.viewer")} />
							<p className={tk.ink}>
								<span className="font-semibold">
									{t("preview.viewerHandle")}
								</span>{" "}
								{data.comment || t("preview.commentPlaceholder")}
							</p>
						</div>
						{reply ? (
							<div className="ms-9 flex gap-2">
								<Dot label={data.username || "y"} />
								<p className={tk.ink} ref={replyRef}>
									<span className="font-semibold">{handle}</span> {reply}
								</p>
							</div>
						) : null}
					</div>

					<div className={cn("grid gap-2 border-t pt-3", tk.line)}>
						<p
							className={cn(
								"flex items-center justify-center gap-1 text-[11px] uppercase tracking-wide",
								tk.muted,
							)}
						>
							<MessageCircle aria-hidden className="size-3" />
							{t("preview.messages")}
						</p>
						<div className="flex items-end gap-2">
							<Dot label={data.username || "y"} />
							<div className="grid max-w-[220px] gap-2">
								<p
									className={cn(
										"whitespace-pre-wrap break-words rounded-[18px] rounded-bl-[6px] px-3 py-2",
										tk.paper,
										tk.ink,
									)}
								>
									{data.namePost && captionStart
										? `${t("preview.aboutPost", { post: captionStart })}\n`
										: ""}
									{data.dmMessage || t("preview.dmPlaceholder")}
									{data.brandingLine ? (
										<span className={cn("mt-1 block text-[11px]", tk.muted)}>
											{t("preview.branding")}
										</span>
									) : null}
								</p>
								{data.inboxAssist ? (
									<span
										className={cn(
											"rounded-[12px] border px-3 py-2 text-center font-semibold",
											tk.line,
											tk.accentText,
										)}
									>
										{t("preview.tapButton")}
									</span>
								) : (
									<span
										className={cn(
											"flex items-center gap-2 overflow-hidden rounded-[12px] border",
											tk.line,
										)}
									>
										<span
											className={cn(
												"grid size-10 shrink-0 place-items-center",
												tk.accentSoft,
											)}
										>
											<Link2
												aria-hidden
												className={cn("size-4", tk.accentText)}
											/>
										</span>
										<span className="min-w-0 py-1 pe-2">
											<span
												className={cn("block truncate font-semibold", tk.ink)}
											>
												{host || t("preview.linkPlaceholder")}
											</span>
											<span className={cn("block truncate text-xs", tk.muted)}>
												{data.dmLink || "https://"}
											</span>
										</span>
									</span>
								)}
								{data.inboxAssist && data.followersOnly ? (
									<span className={cn("text-[11px]", tk.muted)}>
										{t("preview.followersNote", { handle })}
									</span>
								) : null}
							</div>
						</div>
					</div>
				</div>
			</div>
			{data.variants.length > 1 ? (
				<div
					aria-label={t("preview.variants")}
					className="flex flex-wrap justify-center gap-1"
					role="radiogroup"
				>
					{data.variants.map((variant, index) => (
						<button
							aria-checked={index === data.variantIndex}
							aria-label={t("preview.variantN", { n: index + 1 })}
							className={cn(
								"grid size-11 place-items-center rounded-full text-xs font-semibold tabular-nums",
								tk.focus,
								index === data.variantIndex ? tk.accentText : tk.muted,
							)}
							key={`${index}-${variant.length}`}
							onClick={() => onVariantChange(index)}
							role="radio"
							type="button"
						>
							<span
								className={cn(
									"grid size-7 place-items-center rounded-full border",
									index === data.variantIndex ? "border-brand" : tk.line,
								)}
							>
								{index + 1}
							</span>
						</button>
					))}
				</div>
			) : null}
			<figcaption className={cn("text-center text-xs", tk.muted)}>
				{t("preview.caption")}
			</figcaption>
		</figure>
	);
}
