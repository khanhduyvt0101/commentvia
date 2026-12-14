import { authClient } from "@commentvia/api-client/auth";
import { openSupportChat } from "@kit/support-chat/react";
import {
	ChevronDown,
	Download,
	ExternalLink,
	LogOut,
	MessageCircleQuestion,
	Plug,
	ShieldCheck,
	Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { PlanCard } from "@/components/account-plan-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	getResolvedLanguage,
	languageLabels,
	supportedLanguages,
} from "@/i18n";
import { useAccount, useReadiness } from "@/lib/queries";
import { resetUser } from "@/lib/telemetry";
import { type ThemeChoice, useTheme } from "@/lib/theme";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

const card = cn("grid gap-4 p-4 sm:p-6", tk.card);
const h2 = cn("text-base font-semibold tracking-[-0.01em]", tk.ink);
const rowLink = cn(
	"flex min-h-12 items-center gap-3 rounded-[12px] px-3 text-sm font-medium hover:bg-black/[.03] dark:hover:bg-white/[.04]",
	tk.ink,
	tk.focus,
);

function Segmented<T extends string>({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: T;
	options: { value: T; label: string }[];
	onChange: (value: T) => void;
}) {
	return (
		<div
			aria-label={label}
			className={cn(
				"grid w-full grid-cols-3 rounded-[12px] border p-1 sm:max-w-[360px]",
				tk.line,
				tk.paper,
			)}
			role="radiogroup"
		>
			{options.map((option) => (
				<button
					aria-checked={option.value === value}
					className={cn(
						"min-h-11 w-full rounded-[9px] px-2 text-sm leading-tight font-medium",
						tk.focus,
						option.value === value
							? cn(tk.raised, tk.ink, "shadow-sm")
							: tk.muted,
					)}
					key={option.value}
					onClick={() => onChange(option.value)}
					role="radio"
					type="button"
				>
					{option.label}
				</button>
			))}
		</div>
	);
}

/** `/account` (design-spec §5.6): profile, language, theme, plan, billing, data rights and support. */
export default function AccountRoute() {
	const { t, i18n } = useTranslation();
	const navigate = useNavigate();
	const account = useAccount();
	const readiness = useReadiness();
	const { choice: theme, setChoice: setTheme } = useTheme();
	const user = account.data?.user;
	const ig = account.data?.accounts ?? [];
	const initials = (user?.name || user?.email || "")
		.split(/\s+/)
		.map((part) => part[0])
		.join("")
		.slice(0, 2)
		.toUpperCase();

	return (
		<div className="mx-auto grid w-full max-w-[720px] gap-4 pb-10">
			<h1
				className={cn("text-[1.75rem] font-[680] tracking-[-0.025em]", tk.ink)}
			>
				{t("accountPage.title")}
			</h1>

			<section aria-labelledby="profile-title" className={card}>
				<h2 className="sr-only" id="profile-title">
					{t("accountPage.profile")}
				</h2>
				<div className="flex flex-wrap items-center gap-4">
					<Avatar className="size-14">
						<AvatarImage alt="" src={user?.image ?? ""} />
						<AvatarFallback>{initials}</AvatarFallback>
					</Avatar>
					<div className="min-w-0 flex-1">
						<p className={cn("truncate font-semibold", tk.ink)}>
							{user?.name || "\u00a0"}
						</p>
						<p className={cn("truncate text-sm", tk.muted)}>
							{user?.email || "\u00a0"}
						</p>
					</div>
					<button
						className={cn(
							"inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-[12px] border text-sm font-medium sm:w-auto sm:px-4",
							tk.line,
							tk.ink,
							tk.focus,
						)}
						onClick={async () => {
							await authClient.signOut();
							resetUser();
							await navigate("/auth/sign-in");
						}}
						type="button"
					>
						<LogOut aria-hidden className="size-4 rtl:rotate-180" />
						<span className="sr-only sm:not-sr-only">
							{t("account.signOut")}
						</span>
					</button>
				</div>
			</section>

			<section aria-labelledby="prefs-title" className={card}>
				<h2 className={h2} id="prefs-title">
					{t("accountPage.preferences")}
				</h2>
				<div className="grid gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
					<label
						className={cn("text-sm font-medium", tk.ink)}
						htmlFor="language"
					>
						{t("common.language")}
					</label>
					<div className="relative w-full sm:max-w-[360px]">
						<select
							className={cn(
								"h-11 w-full appearance-none ps-3 pe-10 text-base sm:text-sm",
								tk.control,
								tk.focus,
							)}
							id="language"
							onChange={(event) => void i18n.changeLanguage(event.target.value)}
							value={getResolvedLanguage()}
						>
							{supportedLanguages.map((language) => (
								<option key={language} value={language}>
									{languageLabels[language]}
								</option>
							))}
						</select>
						<ChevronDown
							aria-hidden
							className={cn(
								"pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2",
								tk.muted,
							)}
						/>
					</div>
					<span className={cn("text-sm font-medium", tk.ink)}>
						{t("accountPage.theme.label")}
					</span>
					<Segmented
						label={t("accountPage.theme.label")}
						onChange={(value: ThemeChoice) => setTheme(value)}
						options={[
							{ value: "system", label: t("accountPage.theme.system") },
							{ value: "light", label: t("accountPage.theme.light") },
							{ value: "dark", label: t("accountPage.theme.dark") },
						]}
						value={theme}
					/>
				</div>
			</section>

			<PlanCard />

			<section aria-labelledby="ig-title" className={card}>
				<h2 className={h2} id="ig-title">
					{t("accountPage.instagram")}
				</h2>
				<Link
					className={cn(rowLink, "border", tk.line)}
					to="/connections"
					viewTransition
				>
					<Plug aria-hidden className={cn("size-4", tk.accentText)} />
					<span className="flex-1">
						{ig.length
							? ig.map((item) => `@${item.username}`).join(", ")
							: t("accountPage.noInstagram")}
					</span>
					<span className={cn("text-sm", tk.muted)}>
						{t("accountPage.manage")}
					</span>
				</Link>
			</section>

			<section aria-labelledby="data-title" className={card}>
				<h2 className={h2} id="data-title">
					{t("accountPage.data.title")}
				</h2>
				<div className="grid gap-1">
					<button
						className={cn(rowLink, "text-start")}
						onClick={() => openSupportChat()}
						type="button"
					>
						<Download aria-hidden className={cn("size-4", tk.muted)} />
						<span className="flex-1">{t("accountPage.data.export")}</span>
					</button>
					<a
						className={rowLink}
						href={readiness.data?.dataDeletionUrl}
						rel="noreferrer"
						target="_blank"
					>
						<Trash2 aria-hidden className={cn("size-4", tk.failInk)} />
						<span className="flex-1">{t("accountPage.data.delete")}</span>
						<ExternalLink aria-hidden className={cn("size-4", tk.muted)} />
					</a>
					<a
						className={rowLink}
						href={readiness.data?.privacyUrl}
						rel="noreferrer"
						target="_blank"
					>
						<ShieldCheck aria-hidden className={cn("size-4", tk.muted)} />
						<span className="flex-1">{t("accountPage.data.privacy")}</span>
						<ExternalLink aria-hidden className={cn("size-4", tk.muted)} />
					</a>
				</div>
			</section>

			<section aria-labelledby="help-title" className={card}>
				<h2 className={h2} id="help-title">
					{t("accountPage.help.title")}
				</h2>
				<p className={cn("text-sm leading-6", tk.muted)}>
					{t("accountPage.help.body")}
				</p>
				<button
					className={cn(
						"inline-flex h-11 w-fit items-center gap-2 rounded-[12px] px-4 text-sm font-semibold",
						tk.accentFill,
						tk.focus,
					)}
					onClick={() => openSupportChat()}
					type="button"
				>
					<MessageCircleQuestion aria-hidden className="size-4" />
					{t("accountPage.help.cta")}
				</button>
			</section>
		</div>
	);
}
