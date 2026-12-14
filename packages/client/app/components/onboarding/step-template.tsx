import { useTranslation } from "react-i18next";
import { dynKey } from "@/lib/i18n-keys";
import { NICHES, type Niche, starterTemplate } from "@/lib/onboarding";
import { linkError } from "@/lib/rule-form";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

/** Step 1 (spec §5.1): "What do you share links for?" chips -> starter template, plus the link people get. */
export function StepTemplate({
	niche,
	link,
	showErrors,
	onNiche,
	onLink,
}: {
	niche: Niche | null;
	link: string;
	showErrors: boolean;
	onNiche: (niche: Niche) => void;
	onLink: (link: string) => void;
}) {
	const { t } = useTranslation();
	const template = niche
		? starterTemplate(niche, (key) => t(dynKey(key)))
		: null;
	const error = linkError(link);

	return (
		<div className="grid gap-6">
			<div className="grid gap-2">
				<h1 className="text-[clamp(2rem,6vw,2.75rem)] leading-[1.04] font-[760] tracking-[-0.035em] text-ink">
					{t("onboarding.niche.title")}
				</h1>
				<p className="text-base leading-7 text-ink-muted">
					{t("onboarding.niche.body")}
				</p>
			</div>
			<div
				aria-label={t("onboarding.niche.title")}
				className="flex flex-wrap gap-2"
				role="radiogroup"
			>
				{NICHES.map((item) => {
					const active = item === niche;
					return (
						<button
							aria-checked={active}
							className={cn(
								"h-11 rounded-full border px-4 text-sm font-semibold transition-[background-color,border-color,transform] duration-[var(--d-fast)] active:scale-[0.97]",
								active
									? "border-transparent bg-brand-fill text-on-accent"
									: "border-line bg-raised text-ink hover:border-brand/40",
								tk.focus,
							)}
							key={item}
							onClick={() => onNiche(item)}
							role="radio"
							type="button"
						>
							{t(dynKey(`onboarding.niche.${item}`))}
						</button>
					);
				})}
			</div>
			{template ? (
				<div className="cv-card grid gap-3 p-4 sm:p-5">
					<div className="flex flex-wrap items-center gap-2">
						<span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
							{t("onboarding.preview.keywords")}
						</span>
						{template.keywords.map((keyword) => (
							<span
								className="cv-mark rounded-md px-1.5 py-0.5 text-sm font-semibold"
								key={keyword}
							>
								{keyword}
							</span>
						))}
					</div>
					<p className="text-sm leading-6 text-ink">
						<span className="me-2 text-xs font-semibold tracking-wide text-ink-muted uppercase">
							{t("onboarding.preview.dm")}
						</span>
						{template.dmMessage}
					</p>
					{template.replyVariants[0] ? (
						<p className="text-sm leading-6 text-ink-muted">
							<span className="me-2 text-xs font-semibold tracking-wide uppercase">
								{t("onboarding.preview.replies")}
							</span>
							{template.replyVariants[0]}
						</p>
					) : null}
					<label className="grid gap-1.5 pt-1" htmlFor="onboarding-link">
						<span className="text-sm font-semibold text-ink">
							{t("onboarding.link.label")}
						</span>
						<input
							aria-describedby="onboarding-link-hint"
							aria-invalid={showErrors && Boolean(error)}
							autoComplete="url"
							className={cn(
								"h-12 px-3.5 text-base",
								tk.control,
								tk.focus,
								showErrors && error && "border-fail-ink",
							)}
							id="onboarding-link"
							inputMode="url"
							onChange={(event) => onLink(event.target.value)}
							placeholder={t("onboarding.link.placeholder")}
							type="url"
							value={link}
						/>
						<span
							className={cn(
								"text-[13px]",
								showErrors && error ? "text-fail-ink" : "text-ink-muted",
							)}
							id="onboarding-link-hint"
						>
							{showErrors && error
								? t(dynKey(`onboarding.link.${error}`))
								: t("onboarding.link.hint")}
						</span>
					</label>
				</div>
			) : null}
		</div>
	);
}
