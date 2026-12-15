import type { AccountPayload } from "@commentvia/api-client";
import {
	Home,
	ListChecks,
	type LucideIcon,
	Plus,
	Route,
	UserRound,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, NavLink } from "react-router";
import logoMarkUrl from "@/assets/commentvia-mark.png";
import { useUpgrade } from "@/lib/upgrade";
import { dynKey } from "@/lib/i18n-keys";
import { cn } from "@/lib/utils";

type NavItem = { to: string; key: string; icon: LucideIcon };

export const navItems: NavItem[] = [
	{ to: "/", key: "home", icon: Home },
	{ to: "/rules", key: "rules", icon: ListChecks },
	{ to: "/trail", key: "trail", icon: Route },
	{ to: "/account", key: "account", icon: UserRound },
];

/** "Free", "Pro", or "Pro trial · 9 days" from the account's entitlements; opens the upgrade sheet. */
export function PlanPill({ account }: { account: AccountPayload | undefined }) {
	const { t } = useTranslation();
	const openUpgrade = useUpgrade();
	if (!account) return <span className="h-7 w-16 rounded-full bg-line/70" />;
	const { entitlements } = account;
	const label =
		entitlements.tier === "free"
			? t("shell.plan.free")
			: entitlements.reason === "trial"
				? t("shell.plan.trial", { count: entitlements.trialDaysLeft })
				: t("shell.plan.pro");
	return (
		<button
			className={cn(
				"inline-flex h-7 items-center rounded-full px-3 text-xs font-semibold whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
				entitlements.tier === "free"
					? "bg-line/70 text-ink"
					: entitlements.reason === "trial"
						? "bg-brand-soft text-ink ring-1 ring-brand/25"
						: "bg-brand-fill text-on-accent",
			)}
			data-plan-pill
			onClick={() => openUpgrade("plan")}
			type="button"
		>
			{label}
		</button>
	);
}

export function Logo({ compact = false }: { compact?: boolean }) {
	return (
		<Link
			aria-label="CommentVia"
			className="flex items-center gap-2.5"
			to="/"
			viewTransition
		>
			<img
				alt=""
				className="size-9 object-contain"
				height={36}
				src={logoMarkUrl}
				width={36}
			/>
			{compact ? null : (
				<span className="text-lg font-semibold tracking-[-0.02em] text-ink">
					CommentVia
				</span>
			)}
		</Link>
	);
}

/** Connection health at the foot of the rail: green pulse when connected, red when it needs a reconnect. */
function HealthDot({ account }: { account: AccountPayload | undefined }) {
	const { t } = useTranslation();
	const ig = account?.accounts[0];
	const state = !ig ? "none" : ig.status === "connected" ? "ok" : "broken";
	const text =
		state === "ok"
			? t("shell.health.ok", { handle: ig?.username ?? "" })
			: state === "broken"
				? t("shell.health.brokenHandle", { handle: ig?.username ?? "" })
				: t("shell.health.none");
	return (
		<Link
			className={cn(
				"flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs hover:bg-accent",
				state === "broken" ? "font-semibold text-fail-ink" : "text-ink-muted",
			)}
			title={text}
			to="/connections"
			viewTransition
		>
			<span
				aria-hidden
				className={cn(
					"size-2.5 shrink-0 rounded-full",
					state === "ok" && "cv-pulse bg-ok",
					state === "broken" && "bg-fail-ink",
					state === "none" && "bg-queued",
				)}
			/>
			<span className="line-clamp-2 break-all max-xl:sr-only">{text}</span>
		</Link>
	);
}

/** Desktop rail (>= 1024 px): 72 px icon-only up to 1279 px, 232 px with labels from 1280 px. */
export function Rail({ account }: { account: AccountPayload | undefined }) {
	const { t } = useTranslation();
	return (
		<aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col gap-6 border-e border-line bg-raised px-3 py-5 lg:flex xl:w-[232px] xl:px-4">
			<div className="flex justify-center xl:justify-start xl:px-1">
				<span className="xl:hidden">
					<Logo compact />
				</span>
				<span className="hidden xl:block">
					<Logo />
				</span>
			</div>
			<Link
				className="flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-fill text-sm font-semibold text-on-accent shadow-[0_8px_20px_-10px_var(--accent-fill)] transition-transform duration-[var(--d-fast)] active:scale-[0.98]"
				title={t("shell.newRule")}
				to="/rules/new"
				viewTransition
			>
				<Plus aria-hidden className="size-5" />
				<span className="max-xl:sr-only">{t("shell.newRule")}</span>
			</Link>
			<nav aria-label={t("shell.nav")} className="flex flex-col gap-1">
				{navItems.map((item) => (
					<NavLink
						className={({ isActive }) =>
							cn(
								"flex h-11 items-center justify-center gap-3 rounded-xl px-3 text-sm font-medium text-ink-muted transition-colors duration-[var(--d-fast)] hover:bg-accent hover:text-ink xl:justify-start",
								isActive && "bg-brand-soft text-ink hover:bg-brand-soft",
							)
						}
						end={item.to === "/"}
						key={item.to}
						title={t(dynKey(`shell.tab.${item.key}`))}
						to={item.to}
						viewTransition
					>
						<item.icon
							aria-hidden
							className="size-5 shrink-0"
							strokeWidth={1.75}
						/>
						<span className="max-xl:sr-only">
							{t(dynKey(`shell.tab.${item.key}`))}
						</span>
					</NavLink>
				))}
			</nav>
			<div className="mt-auto">
				<HealthDot account={account} />
			</div>
		</aside>
	);
}

/** Phone/tablet bottom tab bar (< 1024 px): 4 tabs with labels + the raised centred "New rule" button. */
export function TabBar() {
	const { t } = useTranslation();
	const [first, second, third, fourth] = navItems as [
		NavItem,
		NavItem,
		NavItem,
		NavItem,
	];
	const tab = (item: NavItem) => (
		<NavLink
			className={({ isActive }) =>
				cn(
					"flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium text-ink-muted",
					isActive && "text-brand",
				)
			}
			end={item.to === "/"}
			key={item.to}
			to={item.to}
			viewTransition
		>
			<item.icon aria-hidden className="size-[22px]" strokeWidth={1.75} />
			<span className="max-w-full truncate">
				{t(dynKey(`shell.tab.${item.key}`))}
			</span>
		</NavLink>
	);
	return (
		<nav
			aria-label={t("shell.nav")}
			className="cv-tabbar fixed inset-x-0 bottom-0 z-40 border-t border-line bg-raised/95 backdrop-blur-md lg:hidden"
		>
			<div className="mx-auto flex max-w-xl items-stretch px-2">
				{tab(first)}
				{tab(second)}
				<div className="flex w-20 shrink-0 justify-center">
					<Link
						aria-label={t("shell.newRule")}
						className="-mt-3 grid size-14 place-items-center rounded-full bg-brand-fill text-on-accent shadow-[0_10px_24px_-10px_var(--accent-fill)] ring-4 ring-paper transition-transform duration-[var(--d-fast)] active:scale-95"
						to="/rules/new"
						viewTransition
					>
						<Plus aria-hidden className="size-6" />
					</Link>
				</div>
				{tab(third)}
				{tab(fourth)}
			</div>
		</nav>
	);
}
