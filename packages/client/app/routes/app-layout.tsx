import { authClient } from "@commentvia/api-client/auth";
import {
	Check,
	LogOut,
	Monitor,
	Moon,
	Plug,
	Sun,
	UserRound,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCallback } from "react";
import { Link, Outlet, redirect, useLocation, useNavigate } from "react-router";
import { Logo, PlanPill, Rail, TabBar } from "@/components/app-nav";
import { BannerSlot } from "@/components/banner-slot";
import { LanguageSwitcher } from "@/components/language-switcher";
import { UpgradeSheet } from "@/components/upgrade-sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAccount } from "@/lib/queries";
import { identifyUser, resetUser } from "@/lib/telemetry";
import { type ThemeChoice, useTheme } from "@/lib/theme";
import { UpgradeProvider } from "@/lib/upgrade";

export async function clientLoader({ request }: { request: Request }) {
	const session = await authClient.getSession();

	if (!session.data?.user) {
		const url = new URL(request.url);
		const next = `${url.pathname}${url.search}${url.hash}`;
		throw redirect(`/auth/sign-in?redirectTo=${encodeURIComponent(next)}`);
	}

	identifyUser(session.data.user.id);
	return { user: session.data.user };
}

const themeIcons = { light: Sun, dark: Moon, system: Monitor } as const;

function AccountMenu() {
	const navigate = useNavigate();
	const session = authClient.useSession();
	const { t } = useTranslation();
	const { choice, setChoice } = useTheme();
	const user = session.data?.user;
	const initials =
		user?.name
			?.split(" ")
			.map((part) => part[0])
			.join("")
			.slice(0, 2)
			.toUpperCase() || "CV";

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<button
					aria-label={t("shell.accountMenu")}
					className="grid size-11 place-items-center rounded-full"
					type="button"
				>
					<Avatar>
						<AvatarImage alt="" src={user?.image ?? ""} />
						<AvatarFallback className="bg-brand-soft text-xs font-semibold text-ink">
							{initials}
						</AvatarFallback>
					</Avatar>
				</button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-60">
				<DropdownMenuLabel>
					<span className="block truncate text-ink">{user?.name}</span>
					<span className="block truncate text-xs font-normal text-ink-muted">
						{user?.email}
					</span>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuGroup>
					<DropdownMenuItem asChild>
						<Link to="/account" viewTransition>
							<UserRound data-icon="inline-start" />
							{t("shell.tab.account")}
						</Link>
					</DropdownMenuItem>
					<DropdownMenuItem asChild>
						<Link to="/connections" viewTransition>
							<Plug data-icon="inline-start" />
							{t("shell.connections")}
						</Link>
					</DropdownMenuItem>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuLabel className="text-xs font-medium text-ink-muted">
					{t("theme.title")}
				</DropdownMenuLabel>
				{(["light", "dark", "system"] as ThemeChoice[]).map((option) => {
					const Icon = themeIcons[option];
					return (
						<DropdownMenuItem key={option} onSelect={() => setChoice(option)}>
							<Icon data-icon="inline-start" />
							{t(`theme.${option}`)}
							{choice === option ? <Check className="ms-auto" /> : null}
						</DropdownMenuItem>
					);
				})}
				<DropdownMenuSeparator />
				<DropdownMenuItem
					onSelect={async () => {
						await authClient.signOut();
						resetUser();
						void navigate("/auth/sign-in");
					}}
				>
					<LogOut data-icon="inline-start" />
					{t("account.signOut")}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

/**
 * Signed-in shell (spec §4): phone/tablet = top bar + bottom tab bar with the raised "New rule" button; desktop
 * (>= 1024 px) = left rail. One banner at a time above the page. `100dvh` (no `100vh`) for in-app browsers.
 */
export default function AppLayout() {
	const account = useAccount();
	const location = useLocation();
	const navigate = useNavigate();
	// `/plan` is Home with the sheet open: closing it leaves the alias for Home.
	const onSheetClose = useCallback(() => {
		if (location.pathname === "/plan") void navigate("/", { replace: true });
	}, [location.pathname, navigate]);

	return (
		<UpgradeProvider onClose={onSheetClose}>
			<div className="flex min-h-dvh bg-paper text-ink">
				<Rail account={account.data} />
				<div className="flex min-w-0 flex-1 flex-col">
					<header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md lg:px-8">
						{/* Same padding + max-width as <main>, so the top bar lines up with the content column. */}
						<div className="mx-auto flex h-16 w-full max-w-[1120px] items-center gap-3">
							<span className="lg:hidden">
								<Logo compact />
							</span>
							<PlanPill account={account.data} />
							<div className="ms-auto flex items-center gap-2">
								<LanguageSwitcher />
								<AccountMenu />
							</div>
						</div>
					</header>
					<main className="flex-1 px-4 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:px-8 lg:pt-6 lg:pb-12">
						<div className="mx-auto flex w-full max-w-[1120px] flex-col gap-6">
							<BannerSlot />
							<Outlet />
						</div>
					</main>
				</div>
				<TabBar />
			</div>
			<UpgradeSheet />
		</UpgradeProvider>
	);
}
