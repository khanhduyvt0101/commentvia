import { orpc } from "@commentvia/api-client/orpc";
import {
	Camera,
	CircleCheck,
	Clock,
	MessageCircle,
	Send,
	ShieldCheck,
	UserRound,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ONBOARDING_RETURN_KEY } from "@/lib/onboarding";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

/**
 * Step 2 (spec §5.1): what each Instagram permission is for (same meaning as `metaConnectionPermissions` in
 * packages/server/src/meta.ts), the Professional-account requirement, and the existing connection flow. Instagram
 * returns to `/connections?provider=meta`, which hands the user back here (ONBOARDING_RETURN_KEY). While the
 * connection is not configured, the step says so and the rule is built paused.
 */
export function StepConnect({
	enabled,
	handle,
	returnedError,
	onContinue,
}: {
	enabled: boolean;
	handle: string | null;
	returnedError: boolean;
	onContinue: () => void;
}) {
	const { t } = useTranslation();
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);

	const connect = async () => {
		setBusy(true);
		setFailed(false);
		try {
			const payload = await orpc.metaConnection();
			if (!payload.authorizationUrl) throw new Error("not configured");
			sessionStorage.setItem(ONBOARDING_RETURN_KEY, "1");
			window.location.href = payload.authorizationUrl;
		} catch {
			setFailed(true);
			setBusy(false);
		}
	};

	const permissions = [
		{ key: "basic", icon: UserRound },
		{ key: "comments", icon: MessageCircle },
		{ key: "messages", icon: Send },
	] as const;

	const soon = !handle && !enabled;
	const list = (
		<section className="grid gap-2.5">
			{soon ? (
				<h2 className="text-sm font-semibold text-ink-muted">
					{t("onboarding.connect.willAsk")}
				</h2>
			) : null}
			<ul className="cv-card grid divide-y divide-line">
				{permissions.map(({ key, icon: Icon }) => (
					<li className="flex items-start gap-3 px-4 py-3 sm:px-5" key={key}>
						<span
							className={cn(
								"mt-0.5 grid size-8 shrink-0 place-items-center rounded-full",
								tk.accentSoft,
								tk.accentText,
							)}
						>
							<Icon aria-hidden className="size-4" />
						</span>
						<p className="text-sm leading-6 text-ink">
							{t(`onboarding.connect.perm.${key}`)}
						</p>
					</li>
				))}
			</ul>
			<p className="flex items-center gap-2 pt-1 text-sm font-medium text-ink">
				<ShieldCheck aria-hidden className="size-4 shrink-0 text-ink-muted" />
				{t("onboarding.connect.requirement")}
			</p>
		</section>
	);

	return (
		<div className="grid gap-6">
			<div className="grid gap-2">
				<h1 className="text-[clamp(2rem,6vw,2.75rem)] leading-[1.04] font-[760] tracking-[-0.035em] text-ink">
					{soon
						? t("onboarding.connect.soonTitle")
						: t("onboarding.connect.title")}
				</h1>
				{soon ? null : (
					<p className="text-base leading-7 text-ink-muted">
						{t("onboarding.connect.body")}
					</p>
				)}
			</div>
			{soon ? null : list}
			{handle ? (
				<div className="grid gap-3">
					<p
						className="flex items-center gap-2 text-sm font-semibold text-ok-ink"
						role="status"
					>
						<CircleCheck aria-hidden className="size-5" />
						{t("onboarding.connect.connected", { handle })}
					</p>
					<PrimaryButton
						label={t("onboarding.continue")}
						onClick={onContinue}
					/>
				</div>
			) : enabled ? (
				<div className="grid gap-3">
					<PrimaryButton
						disabled={busy}
						icon={<Camera aria-hidden className="size-5" />}
						label={
							busy
								? t("onboarding.connect.redirecting")
								: t("onboarding.connect.button")
						}
						onClick={() => void connect()}
					/>
					<p className="text-[13px] text-ink-muted">
						{t("onboarding.connect.trial")}
					</p>
					{failed || returnedError ? (
						<p className="text-sm text-fail-ink" role="alert">
							{t("onboarding.connect.error")}
						</p>
					) : null}
				</div>
			) : (
				<>
					<div className="grid gap-4 rounded-[20px] border border-held/40 bg-held/10 p-4 sm:p-5">
						<p className="flex items-start gap-2.5 text-[15px] leading-6 text-ink">
							<Clock
								aria-hidden
								className="mt-1 size-4 shrink-0 text-held-ink"
							/>
							{t("onboarding.connect.soonBody")}
						</p>
						<PrimaryButton
							label={t("onboarding.connect.continuePaused")}
							onClick={onContinue}
						/>
					</div>
					{list}
				</>
			)}
		</div>
	);
}

export function PrimaryButton({
	label,
	onClick,
	disabled,
	icon,
}: {
	label: string;
	onClick: () => void;
	disabled?: boolean;
	icon?: React.ReactNode;
}) {
	return (
		<button
			className={cn(
				"inline-flex h-12 w-full items-center justify-center gap-2 rounded-[12px] px-5 text-[15px] font-semibold transition-transform duration-[var(--d-fast)] active:scale-[0.98] disabled:opacity-60 sm:w-fit sm:min-w-56",
				tk.accentFill,
				tk.focus,
			)}
			disabled={disabled}
			onClick={onClick}
			type="button"
		>
			{icon}
			{label}
		</button>
	);
}
