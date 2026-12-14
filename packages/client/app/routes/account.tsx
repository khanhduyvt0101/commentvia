import { authClient } from "@commentvia/api-client/auth";
import { LogOut, Plug } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { PlanPill } from "@/components/app-nav";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Skeleton } from "@/components/ui/skeleton";
import { UsageMeter } from "@/components/usage-meter";
import { getResolvedLanguage } from "@/i18n";
import { useAccount } from "@/lib/queries";
import { resetUser } from "@/lib/telemetry";
import { type ThemeChoice, useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export const meta = () => [{ title: "Account · CommentVia" }];

/** Account (spec §5.6), minimal version: profile, plan, usage, connection, language, theme. T7-G2 restyles it. */
export default function AccountRoute() {
	const { t } = useTranslation();
	const locale = getResolvedLanguage();
	const navigate = useNavigate();
	const account = useAccount();
	const { choice, setChoice } = useTheme();
	const data = account.data;

	return (
		<>
			<h1 className="text-[clamp(1.6rem,4vw,2.1rem)] leading-tight font-[680] tracking-[-0.025em] text-ink">
				{t("shell.tab.account")}
			</h1>
			<section className="cv-card flex flex-col gap-4 p-5">
				{data ? (
					<>
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div className="min-w-0">
								<p className="truncate font-semibold text-ink">
									{data.user.name}
								</p>
								<p className="truncate text-sm text-ink-muted">
									{data.user.email}
								</p>
							</div>
							<PlanPill account={data} />
						</div>
						<UsageMeter locale={locale} usage={data.usage} />
					</>
				) : (
					<Skeleton className="h-12 w-2/3" />
				)}
			</section>
			<section className="cv-card flex flex-col divide-y divide-line">
				<Link
					className="flex min-h-14 items-center gap-3 px-5 text-sm font-medium text-ink hover:bg-accent"
					to="/connections"
					viewTransition
				>
					<Plug aria-hidden className="size-4 text-ink-muted" />
					<span className="flex-1">{t("shell.connections")}</span>
					<span className="text-ink-muted">
						{data?.accounts[0]
							? `@${data.accounts[0].username}`
							: t("shell.health.none")}
					</span>
				</Link>
				<div className="flex min-h-14 items-center gap-3 px-5 text-sm font-medium text-ink">
					<span className="flex-1">{t("common.language")}</span>
					<LanguageSwitcher />
				</div>
				<div className="flex min-h-14 flex-wrap items-center gap-3 px-5 py-2 text-sm font-medium text-ink">
					<span className="flex-1">{t("theme.title")}</span>
					<div
						className="inline-flex rounded-full bg-paper p-1 ring-1 ring-line"
						role="radiogroup"
						aria-label={t("theme.title")}
					>
						{(["light", "dark", "system"] as ThemeChoice[]).map((option) => (
							<button
								aria-checked={choice === option}
								className={cn(
									"h-9 rounded-full px-3 text-sm text-ink-muted",
									choice === option &&
										"bg-raised text-ink shadow-sm ring-1 ring-line",
								)}
								key={option}
								onClick={() => setChoice(option)}
								role="radio"
								type="button"
							>
								{t(`theme.${option}`)}
							</button>
						))}
					</div>
				</div>
				<button
					className="flex min-h-14 items-center gap-3 px-5 text-start text-sm font-medium text-fail-ink hover:bg-accent"
					onClick={async () => {
						await authClient.signOut();
						resetUser();
						void navigate("/auth/sign-in");
					}}
					type="button"
				>
					<LogOut aria-hidden className="size-4" />
					{t("account.signOut")}
				</button>
			</section>
		</>
	);
}
