import { X } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { addKeywords, KEYWORD_MAX } from "@/lib/rule-form";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

/** Keyword chip input (§5.5): Enter or comma adds, Backspace on an empty field removes the last chip. */
export function KeywordChips({
	value,
	onChange,
	invalid,
	describedBy,
}: {
	value: string[];
	onChange: (next: string[]) => void;
	invalid?: boolean;
	describedBy?: string;
}) {
	const { t } = useTranslation();
	const [draft, setDraft] = useState("");
	const inputId = useId();

	const commit = (text: string) => {
		const next = addKeywords(value, text);
		if (next.length !== value.length) onChange(next);
		setDraft("");
	};

	return (
		<div className="grid gap-2">
			<label className={cn("text-sm font-medium", tk.ink)} htmlFor={inputId}>
				{t("editor.keywords.label")}
			</label>
			<div
				className={cn(
					"flex min-h-12 flex-wrap items-center gap-2 p-2 focus-within:ring-2 focus-within:ring-brand",
					tk.control,
					invalid && "border-fail-ink",
				)}
			>
				{value.map((keyword) => (
					<span
						className={cn(
							"inline-flex h-8 items-center gap-1 rounded-full ps-3 pe-1 text-sm font-medium",
							tk.accentSoft,
							tk.ink,
						)}
						key={keyword}
					>
						{keyword}
						<button
							aria-label={t("editor.keywords.remove", { keyword })}
							className={cn(
								"relative grid size-6 place-items-center rounded-full after:absolute after:-inset-2.5 after:content-[''] hover:bg-black/5 dark:hover:bg-white/10",
								tk.focus,
							)}
							onClick={() => onChange(value.filter((item) => item !== keyword))}
							type="button"
						>
							<X className="size-3.5" />
						</button>
					</span>
				))}
				<input
					aria-describedby={describedBy}
					aria-invalid={invalid || undefined}
					className={cn(
						"h-8 min-w-32 flex-1 bg-transparent px-1 text-base outline-none sm:text-sm",
						tk.ink,
					)}
					enterKeyHint="done"
					id={inputId}
					maxLength={KEYWORD_MAX * 4}
					onBlur={() => draft.trim() && commit(draft)}
					onChange={(event) => {
						const text = event.target.value;
						if (/[,，、]/.test(text)) commit(text);
						else setDraft(text);
					}}
					onKeyDown={(event) => {
						if (event.key === "Enter" && !event.nativeEvent.isComposing) {
							event.preventDefault();
							commit(draft);
						} else if (event.key === "Backspace" && !draft && value.length) {
							onChange(value.slice(0, -1));
						}
					}}
					placeholder={
						value.length
							? t("editor.keywords.more")
							: t("editor.keywords.placeholder")
					}
					value={draft}
				/>
			</div>
			<p className={cn("text-[13px]", tk.muted)}>{t("editor.keywords.hint")}</p>
		</div>
	);
}
