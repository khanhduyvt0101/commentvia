import { authClient } from "@commentvia/api-client/auth";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { redirect, useNavigate, useSearchParams } from "react-router";
import { Logo } from "@/components/app-nav";
import { ProgressDots } from "@/components/onboarding/progress-dots";
import {
	PrimaryButton,
	StepConnect,
} from "@/components/onboarding/step-connect";
import { StepLive } from "@/components/onboarding/step-live";
import { StepScan } from "@/components/onboarding/step-scan";
import { StepTemplate } from "@/components/onboarding/step-template";
import { countBucket } from "@commentvia/util/events";
import { dynKey } from "@/lib/i18n-keys";
import {
	type Niche,
	nextStep,
	ONBOARDING_DISMISSED_KEY,
	ONBOARDING_DRAFT_KEY,
	ONBOARDING_STEPS,
	type OnboardingStep,
	readDraft,
	starterTemplate,
} from "@/lib/onboarding";
import {
	useConnections,
	useCreateRule,
	useReadiness,
	useScan,
} from "@/lib/queries";
import { linkError } from "@/lib/rule-form";
import { track } from "@/lib/telemetry";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

export async function clientLoader({ request }: { request: Request }) {
	const session = await authClient.getSession();
	if (!session.data?.user) {
		const url = new URL(request.url);
		throw redirect(
			`/auth/sign-in?redirectTo=${encodeURIComponent(url.pathname)}`,
		);
	}
	return null;
}

export const meta = () => [{ title: "Get started · CommentVia" }];

const draftFromStorage = () =>
	typeof window === "undefined"
		? null
		: readDraft(localStorage.getItem(ONBOARDING_DRAFT_KEY));

/**
 * Onboarding (`/onboarding`, spec §5.1): template -> connect Instagram -> missed-comment scan (dry run, only with a
 * connected account) -> live rule. Skippable at every step; Home sends users here until they have a rule or skip.
 * The draft (chip + link) is kept in localStorage so it survives the Instagram redirect.
 */
export default function OnboardingRoute() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [params] = useSearchParams();
	const returned = params.get("provider") === "meta";
	const initial = draftFromStorage();
	const [step, setStep] = useState<OnboardingStep>(
		returned && initial ? "connect" : "template",
	);
	const [niche, setNiche] = useState<Niche | null>(initial?.niche ?? null);
	const [link, setLink] = useState(initial?.link ?? "");
	const [showErrors, setShowErrors] = useState(false);
	const readiness = useReadiness();
	const connections = useConnections();
	const scan = useScan();
	const create = useCreateRule();
	const created = useRef(false);

	const account = connections.data?.accounts.find(
		(item) => item.status === "connected",
	);
	const connected = Boolean(account);
	const enabled =
		readiness.data?.meta.instagramConnectEnabled ??
		connections.data?.configured ??
		false;
	const template = niche
		? starterTemplate(niche, (key) => t(dynKey(key)))
		: null;
	const keyword = template?.keywords[0] ?? "LINK";

	useEffect(() => {
		track("onboarding_step", { step });
	}, [step]);

	useEffect(() => {
		if (niche)
			localStorage.setItem(
				ONBOARDING_DRAFT_KEY,
				JSON.stringify({ niche, link }),
			);
	}, [niche, link]);

	const runScan = () => {
		if (!template) return;
		scan.mutate(template.keywords, {
			onSuccess: (result) =>
				track("scan_completed", {
					found_bucket: countBucket(result.found),
					expiring_bucket: countBucket(result.expiringToday),
				}),
		});
	};

	const createRule = () => {
		if (!template) return;
		create.mutate({
			name: template.name,
			keywords: template.keywords,
			dmMessage: template.dmMessage,
			dmLink: link.trim(),
			replyVariants: template.replyVariants,
			live: connected,
		});
	};

	const go = (next: OnboardingStep) => {
		setStep(next);
		if (next === "scan") runScan();
		if (next === "live" && !created.current) {
			created.current = true;
			createRule();
		}
	};

	const finish = () => {
		localStorage.setItem(ONBOARDING_DISMISSED_KEY, "1");
		localStorage.removeItem(ONBOARDING_DRAFT_KEY);
		void navigate("/", { viewTransition: true });
	};

	const index = ONBOARDING_STEPS.indexOf(step);
	const back =
		step === "connect" ? "template" : step === "scan" ? "connect" : null;

	let body: React.ReactNode;
	if (step === "template") {
		body = (
			<>
				<StepTemplate
					link={link}
					niche={niche}
					onLink={setLink}
					onNiche={setNiche}
					showErrors={showErrors}
				/>
				<PrimaryButton
					disabled={!niche}
					label={t("onboarding.continue")}
					onClick={() => {
						if (linkError(link)) {
							setShowErrors(true);
							document.getElementById("onboarding-link")?.focus();
							return;
						}
						go(nextStep("template", connected));
					}}
				/>
			</>
		);
	} else if (step === "connect") {
		body = (
			<StepConnect
				enabled={enabled}
				handle={account?.username ?? null}
				onContinue={() => go(nextStep("connect", connected))}
				returnedError={returned && Boolean(params.get("error"))}
			/>
		);
	} else if (step === "scan") {
		body = (
			<StepScan
				failed={scan.isError}
				keyword={keyword}
				loading={scan.isPending}
				onContinue={() => go("live")}
				onRetry={runScan}
				result={scan.data}
			/>
		);
	} else {
		body = (
			<StepLive
				failed={create.isError}
				onHome={finish}
				onRetry={createRule}
				rule={create.data}
				saving={create.isPending}
			/>
		);
	}

	return (
		<main className="min-h-dvh bg-paper px-5 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(2.5rem+env(safe-area-inset-bottom))] text-ink">
			<div
				className={cn(
					"mx-auto grid w-full gap-8",
					step === "scan" ? "max-w-[880px]" : "max-w-[560px]",
				)}
			>
				<header className="flex h-12 items-center gap-4">
					{back ? (
						<button
							aria-label={t("onboarding.back")}
							className={cn(
								"-ms-2 grid size-11 place-items-center rounded-full text-ink-muted hover:text-ink",
								tk.focus,
							)}
							onClick={() => setStep(back)}
							type="button"
						>
							<ArrowLeft aria-hidden className="size-5 rtl:rotate-180" />
						</button>
					) : (
						<Logo compact />
					)}
					<div className="flex flex-1 justify-center">
						<ProgressDots index={index} total={ONBOARDING_STEPS.length} />
					</div>
					{step === "live" ? (
						<span className="w-11" />
					) : (
						<button
							className={cn(
								"h-11 rounded-[12px] px-2 text-sm font-semibold text-ink-muted hover:text-ink",
								tk.focus,
							)}
							onClick={finish}
							type="button"
						>
							{t("onboarding.skip")}
						</button>
					)}
				</header>
				<div className="grid gap-6" key={step}>
					{body}
				</div>
			</div>
		</main>
	);
}
