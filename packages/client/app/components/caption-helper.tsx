import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { captionLine } from "@/lib/rule-form";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

/** Copy-ready caption line with the first keyword, in the app's language (§5.5 step 5, growth hook §8). */
export function CaptionHelper({ keyword }: { keyword: string | undefined }) {
	const { t } = useTranslation();
	const [copied, setCopied] = useState(false);
	if (!keyword) {
		return (
			<p className={cn("text-[13px]", tk.muted)}>{t("editor.caption.empty")}</p>
		);
	}
	const line = captionLine(
		keyword,
		t("editor.caption.template", { keyword: "{{keyword}}" }),
	);

	return (
		<div
			className={cn(
				"flex items-center gap-3 rounded-[16px] border p-3",
				tk.line,
				tk.paper,
			)}
		>
			<p className={cn("min-w-0 flex-1 text-sm leading-6", tk.ink)}>{line}</p>
			<button
				className={cn(
					"inline-flex h-11 shrink-0 items-center gap-1.5 rounded-[12px] border px-3 text-sm font-medium",
					tk.line,
					tk.raised,
					copied ? tk.okInk : tk.ink,
					tk.focus,
				)}
				onClick={async () => {
					try {
						await navigator.clipboard.writeText(line);
						setCopied(true);
						window.setTimeout(() => setCopied(false), 1600);
					} catch {
						setCopied(false);
					}
				}}
				type="button"
			>
				{copied ? (
					<Check aria-hidden className="size-4" />
				) : (
					<Copy aria-hidden className="size-4" />
				)}
				<span aria-live="polite">
					{copied ? t("editor.caption.copied") : t("editor.caption.copy")}
				</span>
			</button>
		</div>
	);
}
