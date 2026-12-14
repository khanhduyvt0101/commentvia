import { Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ProBadge } from "@/components/pro-badge";
import { VARIANT_MAX, variantRoom } from "@/lib/rule-form";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

/**
 * Public reply variants (§5.5, pricing §2): rotating, up to `limits.replyVariants` (3 Free / 10 Pro). Focusing a
 * variant shows it in the phone preview.
 */
export function ReplyVariants({
	value,
	onChange,
	planLimit,
	selected,
	onSelect,
	requestsHint,
	error,
}: {
	value: string[];
	onChange: (next: string[]) => void;
	planLimit: number;
	selected: number;
	onSelect: (index: number) => void;
	requestsHint: string;
	error?: string;
}) {
	const { t } = useTranslation();
	const room = variantRoom(value.length, planLimit);
	const hasHint = value.some((variant) => variant.trim() === requestsHint);

	const update = (index: number, text: string) =>
		onChange(value.map((item, i) => (i === index ? text : item)));

	return (
		<div className="grid gap-3">
			<ol className="grid gap-2">
				{value.map((variant, index) => (
					<li className="grid gap-1" key={index}>
						<div className="flex items-start gap-2">
							<span
								className={cn(
									"mt-3 w-5 shrink-0 text-center text-xs font-semibold tabular-nums",
									index === selected ? tk.accentText : tk.muted,
								)}
							>
								{index + 1}
							</span>
							<textarea
								aria-label={t("editor.reply.variantLabel", { n: index + 1 })}
								className={cn(
									"field-sizing-content min-h-[72px] max-h-[200px] min-w-0 flex-1 resize-y p-3 text-base sm:text-sm",
									tk.control,
									tk.focus,
								)}
								maxLength={VARIANT_MAX}
								onChange={(event) => update(index, event.target.value)}
								onFocus={() => onSelect(index)}
								rows={3}
								value={variant}
							/>
							<button
								aria-label={t("editor.reply.remove", { n: index + 1 })}
								className={cn(
									"grid size-11 shrink-0 place-items-center rounded-[12px]",
									tk.muted,
									tk.focus,
								)}
								onClick={() => {
									onChange(value.filter((_, i) => i !== index));
									onSelect(Math.max(0, Math.min(selected, value.length - 2)));
								}}
								type="button"
							>
								<Trash2 className="size-4" />
							</button>
						</div>
						{variant.trim() === requestsHint ? (
							<p className={cn("ms-7 mt-1 text-[13px]", tk.muted)}>
								{t("editor.reply.hintNote")}
							</p>
						) : null}
					</li>
				))}
			</ol>
			{value.length === 0 ? (
				<p className={cn("text-[13px]", tk.muted)}>{t("editor.reply.none")}</p>
			) : null}
			{error ? (
				<p className={cn("text-[13px]", tk.failInk)} role="alert">
					{t(`editor.errors.${error}` as "editor.errors.variantLimit", {
						limit: planLimit,
					})}
				</p>
			) : null}
			<div className="flex flex-wrap items-center gap-2">
				<button
					className={cn(
						"inline-flex h-11 items-center gap-1.5 rounded-[12px] border px-3 text-sm font-medium disabled:opacity-50",
						tk.line,
						tk.ink,
						tk.focus,
					)}
					disabled={room !== "ok"}
					onClick={() => {
						onChange([...value, ""]);
						onSelect(value.length);
					}}
					type="button"
				>
					<Plus aria-hidden className="size-4" />
					{t("editor.reply.add")}
				</button>
				{!hasHint && room === "ok" ? (
					<button
						className={cn(
							"h-11 rounded-[12px] px-3 text-sm font-medium",
							tk.accentText,
							tk.focus,
						)}
						onClick={() => {
							onChange([...value, requestsHint]);
							onSelect(value.length);
						}}
						type="button"
					>
						{t("editor.reply.addHint")}
					</button>
				) : null}
				<span className={cn("text-[13px] tabular-nums", tk.muted)}>
					{t("editor.reply.count", { n: value.length, limit: planLimit })}
				</span>
				{room === "pro" ? (
					<span
						className={cn(
							"inline-flex items-center gap-2 text-[13px]",
							tk.muted,
						)}
					>
						<ProBadge />
						{t("editor.reply.proMore")}
					</span>
				) : null}
			</div>
		</div>
	);
}
