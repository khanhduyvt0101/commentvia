import { useId } from "react";
import { useTranslation } from "react-i18next";
import { ToggleRow } from "@/components/toggle-row";
import { DM_MAX, type RuleForm } from "@/lib/rule-form";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

export function FieldError({ id, message }: { id: string; message?: string }) {
	if (!message) return null;
	return (
		<p className={cn("text-[13px]", tk.failInk)} id={id} role="alert">
			{message}
		</p>
	);
}

/**
 * The DM section (§5.5 step 3): message with a 1,000 character counter, https link, "Name the post in the DM", and
 * the Pro Inbox Assist pair (visible on Free, opening the upgrade prompt instead of toggling).
 */
export function DmFields({
	form,
	set,
	errors,
	inboxAssistLocked,
	onLocked,
	upgrade,
}: {
	form: RuleForm;
	set: (patch: Partial<RuleForm>) => void;
	errors: { dmMessage?: string; dmLink?: string };
	inboxAssistLocked: boolean;
	onLocked: () => void;
	upgrade?: React.ReactNode;
}) {
	const { t, i18n } = useTranslation();
	const messageId = useId();
	const linkId = useId();
	const count = form.dmMessage.length;
	const format = (n: number) => new Intl.NumberFormat(i18n.language).format(n);

	return (
		<div className="grid gap-4">
			<div className="grid gap-2">
				<div className="flex items-baseline justify-between gap-3">
					<label
						className={cn("text-sm font-medium", tk.ink)}
						htmlFor={messageId}
					>
						{t("editor.dm.message")}
					</label>
					<span
						className={cn(
							"text-xs tabular-nums",
							count > DM_MAX ? tk.failInk : tk.muted,
						)}
					>
						{`${format(count)} / ${format(DM_MAX)}`}
					</span>
				</div>
				<textarea
					aria-describedby={errors.dmMessage ? `${messageId}-error` : undefined}
					aria-invalid={Boolean(errors.dmMessage) || undefined}
					className={cn(
						"min-h-28 resize-y p-3 text-base sm:text-sm",
						tk.control,
						tk.focus,
						errors.dmMessage && "border-fail-ink",
					)}
					id={messageId}
					maxLength={DM_MAX + 200}
					onChange={(event) => set({ dmMessage: event.target.value })}
					placeholder={t("editor.dm.messagePlaceholder")}
					value={form.dmMessage}
				/>
				<FieldError id={`${messageId}-error`} message={errors.dmMessage} />
			</div>
			<div className="grid gap-2">
				<label className={cn("text-sm font-medium", tk.ink)} htmlFor={linkId}>
					{t("editor.dm.link")}
				</label>
				<input
					aria-describedby={errors.dmLink ? `${linkId}-error` : undefined}
					aria-invalid={Boolean(errors.dmLink) || undefined}
					autoCapitalize="off"
					autoComplete="url"
					className={cn(
						"h-12 px-3 text-base sm:text-sm",
						tk.control,
						tk.focus,
						errors.dmLink && "border-fail-ink",
					)}
					id={linkId}
					inputMode="url"
					onChange={(event) => set({ dmLink: event.target.value })}
					placeholder="https://"
					spellCheck={false}
					type="url"
					value={form.dmLink}
				/>
				<FieldError id={`${linkId}-error`} message={errors.dmLink} />
			</div>
			<div className={cn("divide-y border-t", tk.line, "divide-line")}>
				<ToggleRow
					checked={form.namePost}
					description={t("editor.dm.namePostBody")}
					label={t("editor.dm.namePost")}
					onChange={(namePost) => set({ namePost })}
				/>
				<ToggleRow
					checked={form.inboxAssist}
					description={t("editor.dm.tapFirstBody")}
					label={t("editor.dm.tapFirst")}
					locked={inboxAssistLocked}
					onChange={(inboxAssist) =>
						set(
							inboxAssist
								? { inboxAssist }
								: { inboxAssist, followersOnly: false },
						)
					}
					onLockedClick={onLocked}
					pro
				/>
				<ToggleRow
					checked={form.followersOnly}
					description={t("editor.dm.followersBody")}
					disabled={!inboxAssistLocked && !form.inboxAssist}
					label={t("editor.dm.followers")}
					locked={inboxAssistLocked}
					onChange={(followersOnly) => set({ followersOnly })}
					onLockedClick={onLocked}
					pro
				/>
			</div>
			{upgrade}
		</div>
	);
}
