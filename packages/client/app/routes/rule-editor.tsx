import { appErrorOf, type MediaItem, type Rule } from "@commentvia/api-client";
import { orpc } from "@commentvia/api-client/orpc";
import { limits } from "@commentvia/util";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { CaptionHelper } from "@/components/caption-helper";
import { DmFields, FieldError } from "@/components/dm-fields";
import { EditorActionBar, Section } from "@/components/editor-chrome";
import { DmPreview, type PreviewData } from "@/components/dm-preview";
import { KeywordChips } from "@/components/keyword-chips";
import { KeywordTester } from "@/components/keyword-tester";
import { PostPicker } from "@/components/post-picker";
import { type UpgradeMoment, UpgradePrompt } from "@/components/pro-badge";
import { ReplyVariants } from "@/components/reply-variants";
import { ToggleRow } from "@/components/toggle-row";
import {
	emptyRuleForm,
	formFromRule,
	keywordOptionState,
	type RuleErrors,
	type RuleForm,
	saveRule,
	validateRuleForm,
	withKeywords,
} from "@/lib/rule-form";
import { queryKeys, useAccount, useRecentMedia, useRule } from "@/lib/queries";
import { track } from "@/lib/telemetry";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

const momentOf = (feature: unknown): UpgradeMoment | null => {
	if (feature === "next_post") return "next_post";
	if (feature === "inbox_assist" || feature === "followers_only")
		return "inbox_assist";
	return null;
};

function Editor({ rule, id }: { rule?: Rule; id?: string }) {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const account = useAccount();
	const plan = account.data?.entitlements.limits ?? limits.free;
	const requestsHint = t("editor.reply.requestsHint");

	const [form, setForm] = useState<RuleForm>(() =>
		rule ? formFromRule(rule) : emptyRuleForm(requestsHint),
	);
	const [showErrors, setShowErrors] = useState(false);
	const [serverError, setServerError] = useState<string | null>(null);
	const [upgrade, setUpgrade] = useState<UpgradeMoment | null>(null);
	const location = useLocation();
	const savedPaused = Boolean(
		(location.state as { savedPaused?: boolean } | null)?.savedPaused,
	);
	const [comment, setComment] = useState("");
	const [variantIndex, setVariantIndex] = useState(0);
	const [previewOpen, setPreviewOpen] = useState(false);
	const [picked, setPicked] = useState<MediaItem | null>(null);

	const set = (patch: Partial<RuleForm>) =>
		setForm((prev) => ({ ...prev, ...patch }));
	const errors: RuleErrors = showErrors
		? validateRuleForm(form, plan.replyVariants)
		: {};
	const message = (key?: string) =>
		key
			? t(`editor.errors.${key}` as "editor.errors.dmRequired", {
					limit: plan.replyVariants,
				})
			: undefined;

	const media = useRecentMedia().data;
	const selected =
		picked ?? media?.items.find((item) => item.id === form.mediaId) ?? null;
	const options = keywordOptionState(form.keywords);

	const save = useMutation({
		mutationFn: () => saveRule(orpc.rule, id, form),
		onSuccess: async (result) => {
			if (result.created) {
				track("rule_created", {
					has_next_post: form.nextPost,
					inbox_assist: form.inboxAssist,
				});
			}
			await queryClient.invalidateQueries({ queryKey: queryKeys.ruleList });
			queryClient.setQueryData(queryKeys.rule(result.rule.id), result.rule);
			if (result.paused) {
				await navigate(`/rules/${result.rule.id}`, {
					replace: true,
					state: { savedPaused: true },
				});
				return;
			}
			await navigate("/rules", { viewTransition: true });
		},
		onError: (error) => {
			const appError = appErrorOf(error);
			if (appError?.code === "pro_required") {
				const moment = momentOf(appError.data.feature);
				if (moment) setUpgrade(moment);
				setServerError(t("editor.errors.proRequired"));
				return;
			}
			setServerError(t("editor.errors.saveFailed"));
		},
	});

	const submit = (event?: React.FormEvent) => {
		event?.preventDefault();
		setShowErrors(true);
		setServerError(null);
		const found = validateRuleForm(form, plan.replyVariants);
		const first = Object.keys(found)[0];
		if (first) {
			document
				.getElementById(`field-${first}`)
				?.scrollIntoView({ behavior: "smooth", block: "center" });
			return;
		}
		save.mutate();
	};

	const previewData: PreviewData = {
		username: media?.username ?? account.data?.accounts[0]?.username ?? "",
		thumbnailUrl: selected?.thumbnailUrl ?? selected?.mediaUrl ?? null,
		caption: form.nextPost
			? t("editor.where.nextPost")
			: (selected?.caption ?? ""),
		comment:
			comment ||
			(form.keywords[0]
				? t("editor.tester.sampleExact", { keyword: form.keywords[0] })
				: ""),
		variants: form.replyVariants,
		variantIndex: Math.min(
			variantIndex,
			Math.max(0, form.replyVariants.length - 1),
		),
		dmMessage: form.dmMessage,
		dmLink: form.dmLink,
		namePost: form.namePost && Boolean(selected) && !form.nextPost,
		inboxAssist: form.inboxAssist,
		followersOnly: form.followersOnly,
		brandingLine: plan.brandingLine,
	};
	const preview = (
		<DmPreview data={previewData} onVariantChange={setVariantIndex} />
	);
	const prompt = (moment: UpgradeMoment) =>
		upgrade === moment ? (
			<UpgradePrompt moment={moment} onClose={() => setUpgrade(null)} />
		) : null;
	const saveLabel = save.isPending ? t("editor.saving") : t("editor.save");

	return (
		<div className="mx-auto w-full max-w-[960px]">
			<div className="mb-5 flex flex-wrap items-center justify-between gap-3">
				<div className="grid gap-1">
					<Link
						className={cn(
							"inline-flex h-8 w-fit items-center gap-1 rounded-[8px] text-sm",
							tk.muted,
							tk.focus,
						)}
						to="/rules"
						viewTransition
					>
						<ArrowLeft aria-hidden className="size-4 rtl:rotate-180" />
						{t("editor.back")}
					</Link>
					<h1
						className={cn(
							"text-[1.75rem] font-[680] tracking-[-0.025em]",
							tk.ink,
						)}
						style={id ? { viewTransitionName: `rule-${id}` } : undefined}
					>
						{id ? t("editor.editTitle") : t("editor.newTitle")}
					</h1>
				</div>
			</div>

			{savedPaused ? (
				<div className="mb-5 grid gap-3">
					<p className={cn("text-sm font-medium", tk.heldInk)} role="status">
						{t("editor.savedPaused")}
					</p>
					<UpgradePrompt moment="rule_limit" />
				</div>
			) : null}

			<div className="lg:grid lg:grid-cols-[minmax(0,560px)_1fr] lg:items-start lg:gap-12">
				<form
					className="grid gap-4 pb-28 lg:pb-10"
					noValidate
					onSubmit={submit}
				>
					<Section
						description={t("editor.where.description")}
						n={1}
						title={t("editor.where.title")}
					>
						<div id="field-where">
							<PostPicker
								invalid={Boolean(errors.where)}
								mediaId={form.mediaId}
								nextPost={form.nextPost}
								nextPostLocked={!plan.nextPostRules}
								onLocked={() => setUpgrade("next_post")}
								onNextPost={(nextPost) => set({ nextPost })}
								onSelect={(item) => {
									setPicked(item);
									set({
										mediaId: item.id,
										postUrl: item.permalink,
										nextPost: false,
									});
								}}
							/>
						</div>
						<FieldError id="where-error" message={message(errors.where)} />
						{prompt("next_post")}
					</Section>

					<Section
						description={t("editor.keywords.description")}
						n={2}
						title={t("editor.keywords.title")}
					>
						<div id="field-keywords">
							<KeywordChips
								describedBy={errors.keywords ? "keywords-error" : undefined}
								invalid={Boolean(errors.keywords)}
								onChange={(keywords) =>
									setForm((prev) => withKeywords(prev, keywords))
								}
								value={form.keywords}
							/>
						</div>
						<FieldError
							id="keywords-error"
							message={message(errors.keywords)}
						/>
						<div className={cn("divide-y border-y", tk.line, "divide-line")}>
							<ToggleRow
								checked={form.ignoreAccents}
								description={t("editor.keywords.accentsBody")}
								label={t("editor.keywords.accents")}
								note={
									options.accentPartial
										? t("editor.keywords.accentsNote")
										: undefined
								}
								onChange={(ignoreAccents) =>
									set({ ignoreAccents, optionsTouched: true })
								}
							/>
							<ToggleRow
								checked={form.allowTypos && !options.typoDisabled}
								description={t("editor.keywords.typosBody")}
								disabled={options.typoDisabled}
								label={t("editor.keywords.typos")}
								note={
									options.typoDisabled
										? t("editor.keywords.typosCjk")
										: options.typoPartial
											? t("editor.keywords.typosShort")
											: undefined
								}
								onChange={(allowTypos) =>
									set({ allowTypos, optionsTouched: true })
								}
							/>
						</div>
						<KeywordTester
							comment={comment}
							onCommentChange={setComment}
							options={{
								keywords: form.keywords,
								ignoreAccents: form.ignoreAccents,
								allowTypos: form.allowTypos && !options.typoDisabled,
							}}
						/>
					</Section>

					<Section
						description={t("editor.dm.description")}
						n={3}
						title={t("editor.dm.title")}
					>
						<div className="relative grid gap-4" id="field-dmMessage">
							<span className="sr-only" id="field-dmLink" />
							<DmFields
								errors={{
									dmMessage: message(errors.dmMessage),
									dmLink: message(errors.dmLink),
								}}
								form={form}
								inboxAssistLocked={!plan.inboxAssist}
								onLocked={() => setUpgrade("inbox_assist")}
								set={set}
								upgrade={prompt("inbox_assist")}
							/>
						</div>
					</Section>

					<Section
						description={t("editor.reply.description")}
						n={4}
						title={t("editor.reply.title")}
					>
						<div id="field-replyVariants">
							<ReplyVariants
								error={errors.replyVariants}
								onChange={(replyVariants) => set({ replyVariants })}
								onSelect={setVariantIndex}
								planLimit={plan.replyVariants}
								requestsHint={requestsHint}
								selected={variantIndex}
								value={form.replyVariants}
							/>
						</div>
					</Section>

					<Section
						description={t("editor.caption.description")}
						n={5}
						title={t("editor.caption.title")}
					>
						<CaptionHelper keyword={form.keywords[0]} />
					</Section>

					{serverError ? (
						<p className={cn("text-sm", tk.failInk)} role="alert">
							{serverError}
						</p>
					) : null}
					<button className="sr-only" type="submit">
						{saveLabel}
					</button>
				</form>

				<aside
					aria-label={t("editor.preview")}
					className="hidden lg:block lg:self-stretch"
				>
					{/* Preview and Save stay in view while the long form scrolls. */}
					<div className="sticky top-24 ms-auto grid w-[300px] gap-4">
						{preview}
						<button
							className={cn(
								"inline-flex h-12 w-full items-center justify-center rounded-[12px] text-sm font-semibold",
								tk.accentFill,
								tk.focus,
							)}
							disabled={save.isPending}
							onClick={() => submit()}
							type="button"
						>
							{saveLabel}
						</button>
					</div>
				</aside>
			</div>

			<EditorActionBar
				onSave={() => submit()}
				preview={preview}
				previewOpen={previewOpen}
				saveLabel={saveLabel}
				saving={save.isPending}
				setPreviewOpen={setPreviewOpen}
			/>
		</div>
	);
}

/** `/rules/new` and `/rules/:id` (design-spec §5.5). */
export default function RuleEditorRoute() {
	const { t } = useTranslation();
	const { id } = useParams();
	const rule = useRule(id);

	if (id && rule.isPending) {
		return (
			<div aria-busy className="mx-auto grid w-full max-w-[560px] gap-4">
				{[0, 1, 2].map((n) => (
					<div
						className={cn(
							"h-40 animate-pulse rounded-[20px] motion-reduce:animate-none",
							tk.queued,
						)}
						key={n}
					/>
				))}
			</div>
		);
	}
	if (id && rule.isError) {
		return (
			<div
				className={cn("mx-auto grid max-w-[560px] gap-3 p-6", tk.card)}
				role="alert"
			>
				<p className={cn("font-semibold", tk.ink)}>{t("editor.notFound")}</p>
				<Link
					className={cn("text-sm font-medium", tk.accentText, tk.focus)}
					to="/rules"
				>
					{t("editor.back")}
				</Link>
			</div>
		);
	}
	return <Editor id={id} key={id ?? "new"} rule={rule.data} />;
}
