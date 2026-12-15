import type { Rule } from "@commentvia/api-client";
import { Image, MailOpen, Send } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

/** Keyword chips (read-only). The editor's input version lives in `keyword-chips.tsx` (T7-G2). */
export function KeywordList({
	keywords,
	max = 4,
}: {
	keywords: string[];
	max?: number;
}) {
	const { t } = useTranslation();
	const shown = keywords.slice(0, max);
	const more = keywords.length - shown.length;
	return (
		<ul aria-label={t("rulesList.keywords")} className="flex flex-wrap gap-1.5">
			{shown.map((keyword) => (
				<li
					className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-ink"
					key={keyword}
				>
					{keyword}
				</li>
			))}
			{more > 0 ? (
				<li className="rounded-full bg-line/70 px-2.5 py-1 text-xs font-semibold text-ink-muted">
					+{more}
				</li>
			) : null}
		</ul>
	);
}

/**
 * A rule on `/rules` (spec §5.4): name, post tile or "Next post", keyword chips, today's sent/opened and the live
 * switch (44 px hit area). The title carries `view-transition-name: rule-<id>` for the morph into the editor.
 */
export function RuleCard({
	rule,
	onToggle,
	pending,
	locale,
	paused = false,
	thumbnailUrl,
	children,
}: {
	rule: Rule;
	/** DMs paused (connection broken): the rule stays on, but "Live" is not shown as healthy green. */
	paused?: boolean;
	/** The post's current image from `media.recent` (short-lived Instagram URL); absent = the quiet tile. */
	thumbnailUrl?: string;
	onToggle: (live: boolean) => void;
	pending: boolean;
	locale: string;
	/** Slot under the card (inline upgrade card on `rule_limit`). */
	children?: React.ReactNode;
}) {
	const { t } = useTranslation();
	const number = new Intl.NumberFormat(locale);
	const switchId = `live-${rule.id}`;
	// An expired or blocked Instagram URL falls back to the tile instead of a broken image.
	const [failedUrl, setFailedUrl] = useState<string | null>(null);
	const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
	const image =
		rule.mediaId && thumbnailUrl && thumbnailUrl !== failedUrl
			? thumbnailUrl
			: null;

	return (
		<li className="flex flex-col gap-2">
			<article
				className={cn(
					"cv-card relative flex gap-4 p-4 transition-shadow duration-[var(--d-fast)] hover:ring-1 hover:ring-line sm:p-5",
				)}
			>
				{/* The post's real image when Instagram still lists it, faded in over the quiet tile (never a fake photo); the
				    edge is drawn on top so it shows over pale and dark photos alike. Off rules dim the photo only; once it has
				    loaded the tile underneath is dropped so its glyph never shows through a dimmed photo. */}
				<div className="relative size-14 shrink-0 overflow-hidden rounded-[12px] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-ink/10 after:ring-inset sm:size-16">
					{image && loadedUrl === image ? null : rule.nextPost &&
						!rule.mediaId ? (
						<span
							className={cn(
								"grid size-full place-items-center rounded-[inherit] border border-dashed px-1 text-center text-[11px] leading-tight font-semibold",
								rule.live
									? "border-brand/50 bg-brand-soft/50 text-ink"
									: "border-line text-ink-muted",
							)}
						>
							{t("rulesList.nextPost")}
						</span>
					) : (
						<span
							aria-hidden
							className="grid size-full place-items-center bg-line/40 text-ink-muted/70"
						>
							<Image className="size-4" strokeWidth={1.75} />
						</span>
					)}
					{image ? (
						<img
							alt=""
							className={cn(
								"absolute inset-0 size-full object-cover transition-opacity duration-[var(--d-fast)] motion-reduce:transition-none",
								loadedUrl !== image
									? "opacity-0"
									: rule.live
										? "opacity-100"
										: "opacity-60 grayscale",
							)}
							decoding="async"
							onError={() => setFailedUrl(image)}
							onLoad={() => setLoadedUrl(image)}
							referrerPolicy="no-referrer"
							src={image}
						/>
					) : null}
				</div>
				<div className="flex min-w-0 flex-1 flex-col gap-2.5">
					<div className="flex items-start justify-between gap-3">
						<h3
							className={cn(
								"min-w-0 text-base font-semibold",
								rule.live ? "text-ink" : "text-ink-muted",
							)}
						>
							<Link
								className="block truncate after:absolute after:inset-0 after:rounded-[20px] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-brand"
								style={{ viewTransitionName: `rule-${rule.id}` }}
								to={`/rules/${rule.id}`}
								viewTransition
							>
								{rule.name}
							</Link>
						</h3>
						<div className="relative z-10 flex shrink-0 items-center gap-2">
							<label
								className={cn(
									"text-xs font-semibold",
									rule.live && !paused ? "text-ok-ink" : "text-ink-muted",
								)}
								htmlFor={switchId}
							>
								{rule.live ? t("rulesList.live") : t("rulesList.off")}
							</label>
							<Switch
								aria-label={t("rulesList.toggle", { name: rule.name })}
								checked={rule.live}
								disabled={pending}
								id={switchId}
								onCheckedChange={onToggle}
							/>
						</div>
					</div>
					<KeywordList keywords={rule.keywords} />
					<p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
						<span className="font-medium">{t("rulesList.today")}</span>
						<span className="inline-flex items-center gap-1">
							<Send aria-hidden className="size-3.5" strokeWidth={1.75} />
							<span className="cv-num font-semibold text-ink">
								{number.format(rule.today.sent)}
							</span>
							{t("rulesList.sent")}
						</span>
						<span className="inline-flex items-center gap-1">
							<MailOpen aria-hidden className="size-3.5" strokeWidth={1.75} />
							<span className="cv-num font-semibold text-ink">
								{number.format(rule.today.opened)}
							</span>
							{t("rulesList.opened")}
						</span>
					</p>
				</div>
			</article>
			{children}
		</li>
	);
}
