import type { IgAccount, PlatformReadiness } from "@commentvia/api-client";
import { authClient } from "@commentvia/api-client/auth";
import { orpc } from "@commentvia/api-client/orpc";
import {
	ChevronDown,
	CircleCheck,
	ExternalLink,
	KeyRound,
	Link2,
	RefreshCw,
	ShieldCheck,
	TriangleAlert,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router";
import { ONBOARDING_RETURN_KEY } from "@/lib/onboarding";
import { useConnections, useReadiness } from "@/lib/queries";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

/** Codes set by the API's `/meta/oauth/callback` redirect (`/connections?provider=meta&error=<code>`). */
const errorCodes = [
	"not_configured",
	"denied",
	"invalid_request",
	"signed_out",
	"invalid_state",
	"account_in_use",
	"exchange_failed",
	"subscribe_failed",
] as const;
type ErrorCode = (typeof errorCodes)[number];

const card = cn("grid gap-4 p-4 sm:p-6", tk.card);
const button = cn(
	"inline-flex h-11 items-center gap-2 rounded-[12px] px-4 text-sm font-semibold disabled:opacity-50",
	tk.focus,
);

const ago = (iso: string, locale: string) => {
	const seconds = (new Date(iso).getTime() - Date.now()) / 1000;
	const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
	const abs = Math.abs(seconds);
	if (abs < 60) return format.format(Math.round(seconds), "second");
	if (abs < 3600) return format.format(Math.round(seconds / 60), "minute");
	if (abs < 86_400) return format.format(Math.round(seconds / 3600), "hour");
	return format.format(Math.round(seconds / 86_400), "day");
};

/** Connection health dot: 2 s soft pulse while connected, none under reduced motion (§5.6). */
function HealthDot({ ok }: { ok: boolean }) {
	return (
		<span aria-hidden className="relative grid size-3 place-items-center">
			{ok ? (
				<span
					className={cn(
						"absolute inset-0 animate-ping rounded-full opacity-40 [animation-duration:2s] motion-reduce:hidden",
						tk.okFill,
					)}
				/>
			) : null}
			<span
				className={cn("size-2.5 rounded-full", ok ? tk.okFill : "bg-fail-ink")}
			/>
		</span>
	);
}

function AccountCard({
	account,
	onReconnect,
	busy,
}: {
	account: IgAccount;
	onReconnect: () => void;
	busy: boolean;
}) {
	const { t, i18n } = useTranslation();
	const ok = account.status === "connected";
	const reconnect = (
		<button
			className={cn(
				button,
				ok
					? cn("border", tk.line, tk.raised, tk.ink)
					: cn(tk.accentFill, "max-sm:w-full max-sm:justify-center"),
			)}
			disabled={busy}
			onClick={onReconnect}
			type="button"
		>
			<RefreshCw aria-hidden className="size-4" />
			{t("connectionsPage.reconnect")}
		</button>
	);
	const disconnect = (
		<a
			className={cn(
				button,
				"border",
				tk.line,
				tk.raised,
				tk.ink,
				!ok && "max-sm:w-full max-sm:justify-center",
			)}
			href="https://www.instagram.com/accounts/manage_access/"
			rel="noreferrer"
			target="_blank"
		>
			{t("connectionsPage.disconnect")}
			<ExternalLink aria-hidden className="size-4" />
		</a>
	);
	return (
		<div
			className={cn("grid gap-3 rounded-[16px] border p-4", tk.line, tk.paper)}
		>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="min-w-0">
					<p
						className={cn(
							"flex min-w-0 items-center gap-2 font-semibold",
							tk.ink,
						)}
					>
						<HealthDot ok={ok} />
						<span className="truncate">@{account.username}</span>
					</p>
					<p className={cn("text-sm", ok ? tk.okInk : tk.failInk)}>
						{ok
							? account.lastWebhookAt
								? t("connectionsPage.connectedLast", {
										when: ago(account.lastWebhookAt, i18n.language),
									})
								: t("connectionsPage.connectedWaiting")
							: t(`connectionsPage.status.${account.status}`)}
					</p>
				</div>
				{ok ? (
					<div className="flex flex-wrap gap-2">
						{reconnect}
						{disconnect}
					</div>
				) : null}
			</div>
			{ok ? (
				<p className={cn("text-[13px] leading-5", tk.muted)}>
					{account.tokenExpiresAt
						? t("connectionsPage.renews", {
								date: new Intl.DateTimeFormat(i18n.language, {
									dateStyle: "medium",
								}).format(new Date(account.tokenExpiresAt)),
							})
						: t("connectionsPage.renewsNoDate")}{" "}
					{t("connectionsPage.disconnectNote")}
				</p>
			) : (
				// Broken: explanation first, then the actions; renewal and the "to disconnect" note would only add alarm.
				<>
					<div
						className="flex items-start gap-2.5 rounded-[12px] border border-fail-ink/30 bg-fail-ink/8 p-3 text-sm"
						role="alert"
					>
						<TriangleAlert
							aria-hidden
							className={cn("mt-0.5 size-4 shrink-0", tk.failInk)}
						/>
						<p className="grid gap-0.5">
							<span className={cn("font-semibold", tk.failInk)}>
								{t("connectionsPage.paused.title")}
							</span>
							<span className={tk.ink}>
								{t("connectionsPage.paused.body", {
									handle: account.username,
								})}
							</span>
						</p>
					</div>
					<div className="flex flex-wrap gap-2">
						{reconnect}
						{disconnect}
					</div>
				</>
			)}
		</div>
	);
}

/** Reviewer material (Meta/Google app review): callback URLs, sign-in buttons and checklists, folded away. */
function ReviewDetails({ readiness }: { readiness: PlatformReadiness }) {
	const { t } = useTranslation();
	const rows = [
		["Meta OAuth callback", readiness.meta.connectionRedirectUri],
		["Graph API version", readiness.meta.graphApiVersion],
		["Facebook Login callback", readiness.meta.authRedirectUri],
		["Google redirect URI", readiness.google.redirectUri],
		["Privacy policy", readiness.privacyUrl],
		["Terms of service", readiness.termsUrl],
		["Data deletion", readiness.dataDeletionUrl],
	];
	const signIn = (provider: "google" | "facebook") =>
		authClient.signIn.social({
			callbackURL: "/",
			provider,
			scopes:
				provider === "google"
					? readiness.google.scopes.map((scope) => scope.name)
					: ["email", "public_profile"],
		});
	return (
		<details
			className={cn("group rounded-[20px] border p-4", tk.line, tk.raised)}
		>
			<summary
				className={cn(
					"flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold [&::-webkit-details-marker]:hidden",
					tk.ink,
					tk.focus,
				)}
			>
				<ShieldCheck aria-hidden className={cn("size-4", tk.muted)} />
				<span className="flex-1">{t("connectionsPage.review")}</span>
				<ChevronDown
					aria-hidden
					className={cn(
						"size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none",
						tk.muted,
					)}
				/>
			</summary>
			<div className="mt-4 grid gap-3">
				<dl className="grid gap-2 sm:grid-cols-2">
					{rows.map(([label, value]) => (
						<div
							className={cn(
								"grid gap-1 rounded-[12px] border p-3",
								tk.line,
								tk.paper,
							)}
							key={label}
						>
							<dt className={cn("text-xs font-medium", tk.muted)}>{label}</dt>
							<dd className={cn("break-all font-mono text-xs", tk.ink)}>
								{value}
							</dd>
						</div>
					))}
				</dl>
				<div className="flex flex-wrap gap-2">
					<button
						className={cn(button, "border", tk.line, tk.ink)}
						disabled={!readiness.google.enabled}
						onClick={() => signIn("google")}
						type="button"
					>
						<KeyRound aria-hidden className="size-4" />
						Continue with Google
					</button>
					<button
						className={cn(button, "border", tk.line, tk.ink)}
						disabled={!readiness.meta.enabled}
						onClick={() => signIn("facebook")}
						type="button"
					>
						<KeyRound aria-hidden className="size-4" />
						Continue with Facebook
					</button>
				</div>
				<ul
					className={cn(
						"grid list-disc gap-1 ps-5 text-[13px] leading-5",
						tk.muted,
					)}
				>
					{[
						...readiness.meta.reviewChecklist,
						...readiness.google.verificationChecklist,
					].map((item) => (
						<li key={item}>{item}</li>
					))}
				</ul>
			</div>
		</details>
	);
}

/** `/connections` (design-spec §5.6). Meta's OAuth returns here: `?provider=meta[&error=<code>]` (kept from T1). */
export default function ConnectionsRoute() {
	const { t } = useTranslation();
	const readiness = useReadiness();
	const connections = useConnections();
	const [searchParams] = useSearchParams();
	const [busy, setBusy] = useState(false);
	const returned = searchParams.get("provider") === "meta";
	const rawError = returned ? searchParams.get("error") : null;
	const error: ErrorCode | "unknown" | null = rawError
		? (errorCodes as readonly string[]).includes(rawError)
			? (rawError as ErrorCode)
			: "unknown"
		: null;
	const enabled =
		readiness.data?.meta.instagramConnectEnabled ??
		connections.data?.configured ??
		false;
	const accounts = connections.data?.accounts ?? [];
	const navigate = useNavigate();

	// Started from onboarding: Instagram still returns here (server path unchanged); hand the user back.
	useEffect(() => {
		if (!returned || sessionStorage.getItem(ONBOARDING_RETURN_KEY) !== "1")
			return;
		sessionStorage.removeItem(ONBOARDING_RETURN_KEY);
		const query = rawError ? `&error=${encodeURIComponent(rawError)}` : "";
		void navigate(`/onboarding?provider=meta${query}`, { replace: true });
	}, [returned, rawError, navigate]);

	const connect = async () => {
		setBusy(true);
		try {
			const payload = await orpc.metaConnection();
			if (payload.authorizationUrl)
				window.location.href = payload.authorizationUrl;
		} finally {
			setBusy(false);
		}
	};

	let body: React.ReactNode;
	if (connections.isPending || readiness.isPending) {
		body = (
			<div
				className={cn(
					"h-24 animate-pulse rounded-[16px] motion-reduce:animate-none",
					tk.queued,
				)}
			/>
		);
	} else if (connections.isError) {
		body = (
			<p className={cn("text-sm", tk.failInk)} role="alert">
				{t("connectionsPage.loadError")}
			</p>
		);
	} else if (accounts.length) {
		body = accounts.map((account) => (
			<AccountCard
				account={account}
				busy={busy || !enabled}
				key={account.id}
				onReconnect={connect}
			/>
		));
	} else {
		body = (
			<div
				className={cn(
					"grid gap-3 rounded-[16px] border border-dashed p-4",
					tk.line,
					tk.paper,
				)}
			>
				<p className={cn("text-sm leading-6", tk.ink)}>
					{t("connectionsPage.none")}
				</p>
				<button
					className={cn(button, "w-fit", tk.accentFill)}
					disabled={busy || !enabled}
					onClick={connect}
					type="button"
				>
					<Link2 aria-hidden className="size-4" />
					{t("connectionsPage.connect")}
				</button>
				{enabled ? null : (
					<p className={cn("text-[13px]", tk.heldInk)}>
						{t("connectionsPage.notAvailable")}
					</p>
				)}
			</div>
		);
	}

	return (
		<div className="mx-auto grid w-full max-w-[720px] gap-4 pb-10">
			<div className="grid gap-1">
				<h1
					className={cn(
						"text-[1.75rem] font-[680] tracking-[-0.025em]",
						tk.ink,
					)}
				>
					{t("connectionsPage.title")}
				</h1>
				<p className={cn("text-sm leading-6", tk.muted)}>
					{t("connectionsPage.description")}
				</p>
			</div>

			{error ? (
				<p
					className={cn(
						"flex items-start gap-2 rounded-[16px] border p-4 text-sm",
						tk.line,
						tk.raised,
						tk.failInk,
					)}
					role="alert"
				>
					<TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
					{t(`connectionsPage.errors.${error}`)}
				</p>
			) : returned && accounts.length ? (
				<p
					className={cn(
						"flex items-center gap-2 rounded-[16px] border p-4 text-sm font-medium",
						tk.line,
						tk.raised,
						tk.okInk,
					)}
					role="status"
				>
					<CircleCheck aria-hidden className="size-4" />
					{t("connectionsPage.connectedNow")}
				</p>
			) : null}

			<section aria-labelledby="ig-title" className={card}>
				<div className="grid gap-1">
					<h2 className={cn("text-base font-semibold", tk.ink)} id="ig-title">
						Instagram
					</h2>
					<p className={cn("text-sm leading-6", tk.muted)}>
						{t("connectionsPage.igBody")}
					</p>
				</div>
				{body}
				{readiness.data ? (
					<div className={cn("grid gap-2 border-t pt-4", tk.line)}>
						<h3 className={cn("text-sm font-semibold", tk.ink)}>
							{t("connectionsPage.permissions")}
						</h3>
						<ul className="grid gap-2">
							{readiness.data.meta.requestedPermissions.map((scope) => (
								<li className="flex gap-2" key={scope.name}>
									<CircleCheck
										aria-hidden
										className={cn("mt-1 size-4 shrink-0", tk.okInk)}
									/>
									<span className="grid gap-0.5">
										<span className={cn("text-[15px] leading-6", tk.ink)}>
											{scope.reason}
										</span>
										<code className={cn("text-xs break-all", tk.muted)}>
											{scope.name}
										</code>
									</span>
								</li>
							))}
						</ul>
					</div>
				) : null}
			</section>

			{readiness.data ? <ReviewDetails readiness={readiness.data} /> : null}
		</div>
	);
}
