import { Eye } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

/** One numbered editor section card (design-spec §5.5). */
export function Section({
	n,
	title,
	description,
	children,
}: {
	n: number;
	title: string;
	description?: string;
	children: React.ReactNode;
}) {
	return (
		<section
			aria-labelledby={`section-${n}`}
			className={cn("grid gap-4 p-4 sm:p-6", tk.card)}
		>
			<header className="flex items-start gap-3">
				<span
					aria-hidden
					className={cn(
						"grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums",
						tk.accentSoft,
						tk.accentText,
					)}
				>
					{n}
				</span>
				<div className="grid gap-1">
					<h2
						className={cn("text-base font-semibold tracking-[-0.01em]", tk.ink)}
						id={`section-${n}`}
					>
						{title}
					</h2>
					{description ? (
						<p className={cn("text-sm leading-6", tk.muted)}>{description}</p>
					) : null}
				</div>
			</header>
			{children}
		</section>
	);
}

/**
 * Phone/tablet chrome of the editor (§5.5): the sticky bottom bar "Preview" + "Save", and the bottom sheet with the
 * phone preview. Hidden from 1024 px, where the preview sits in the right column. The bar rests on the shell's tab
 * bar (64 px + safe area); its bottom padding leaves room for the raised "New rule" button.
 */
export function EditorActionBar({
	saveLabel,
	saving,
	onSave,
	preview,
	previewOpen,
	setPreviewOpen,
}: {
	saveLabel: string;
	saving: boolean;
	onSave: () => void;
	preview: React.ReactNode;
	previewOpen: boolean;
	setPreviewOpen: (open: boolean) => void;
}) {
	const { t } = useTranslation();
	return (
		<>
			<div
				className={cn(
					"sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 flex gap-3 border-t px-4 pt-3 pb-5 backdrop-blur lg:hidden",
					tk.line,
					"bg-[color-mix(in_oklab,var(--paper)_88%,transparent)]",
				)}
			>
				<button
					className={cn(
						"inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[12px] border text-sm font-semibold",
						tk.line,
						tk.raised,
						tk.ink,
						tk.focus,
					)}
					onClick={() => setPreviewOpen(true)}
					type="button"
				>
					<Eye aria-hidden className="size-4" />
					{t("editor.preview")}
				</button>
				<button
					className={cn(
						"inline-flex h-12 flex-1 items-center justify-center rounded-[12px] text-sm font-semibold",
						tk.accentFill,
						tk.focus,
					)}
					disabled={saving}
					onClick={onSave}
					type="button"
				>
					{saveLabel}
				</button>
			</div>

			<Sheet onOpenChange={setPreviewOpen} open={previewOpen}>
				<SheetContent
					className={cn(
						"max-h-[92dvh] overflow-y-auto rounded-t-[28px] pb-[max(16px,env(safe-area-inset-bottom))]",
						tk.paper,
					)}
					side="bottom"
				>
					<SheetHeader>
						<SheetTitle>{t("editor.preview")}</SheetTitle>
						<SheetDescription>{t("editor.previewBody")}</SheetDescription>
					</SheetHeader>
					<div className="pb-4">{preview}</div>
				</SheetContent>
			</Sheet>
		</>
	);
}
