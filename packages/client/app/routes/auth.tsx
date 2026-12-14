import type { PlatformReadiness } from "@commentvia/api-client";
import { authClient } from "@commentvia/api-client/auth";
import { orpc } from "@commentvia/api-client/orpc";
import {
	AuthUIProvider,
	AuthView,
	type AuthViewPath,
	type SocialOptions,
} from "better-auth-ui";
import { useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
	Link,
	useLoaderData,
	useLocation,
	useNavigate,
	useParams,
} from "react-router";
import { Toaster } from "sonner";
import logoMarkUrl from "@/assets/commentvia-mark.png";
import { authLocalizationByLanguage } from "@/auth-localization";
import { LanguageSwitcher } from "@/components/language-switcher";
import { getResolvedLanguage } from "@/i18n";

const viewMap: Record<string, AuthViewPath> = {
	"forgot-password": "FORGOT_PASSWORD",
	"reset-password": "RESET_PASSWORD",
	"sign-in": "SIGN_IN",
	"sign-out": "SIGN_OUT",
	"sign-up": "SIGN_UP",
};

export async function clientLoader() {
	return orpc.platformReadiness();
}

export default function AuthRoute() {
	const navigate = useNavigate();
	const location = useLocation();
	// better-auth-ui re-runs its post-sign-in redirect effect whenever its transition settles or `navigate` changes;
	// each run started a new navigation (and the dashboard loader) before the previous one finished, so on a slow
	// network the app looped on /rpc/dashboard until the browser failed the requests. Navigate once per target until
	// the location changes.
	const pendingHref = useRef<string | null>(null);
	useEffect(() => {
		pendingHref.current = null;
	}, [location.key]);
	const navigateTo = useCallback(
		(href: string, replace = false) => {
			if (pendingHref.current === href) {
				return;
			}
			pendingHref.current = href;
			void navigate(href, { replace });
		},
		[navigate],
	);
	const replaceTo = useCallback(
		(href: string) => navigateTo(href, true),
		[navigateTo],
	);
	const params = useParams();
	const readiness = useLoaderData() as PlatformReadiness;
	const { t } = useTranslation();
	const view = viewMap[params.view ?? "sign-in"] ?? "SIGN_IN";
	const redirectTo =
		new URLSearchParams(location.search).get("redirectTo") ?? "/";
	const localization = authLocalizationByLanguage[getResolvedLanguage()];
	const authCallbackUrl = redirectTo.startsWith("/") ? redirectTo : "/";
	const socialProviders: SocialOptions["providers"] = [];

	if (readiness.google.enabled) {
		socialProviders.push("google");
	}

	if (readiness.meta.enabled) {
		socialProviders.push("facebook");
	}

	const social: SocialOptions | undefined = socialProviders.length
		? {
				providers: socialProviders,
				signIn: (params) =>
					authClient.signIn.social({
						...params,
						callbackURL: params.callbackURL ?? authCallbackUrl,
						scopes:
							params.provider === "google"
								? readiness.google.scopes.map((scope) => scope.name)
								: ["email", "public_profile"],
					}),
			}
		: undefined;

	return (
		<AuthUIProvider
			authClient={authClient}
			basePath="/auth"
			credentials={{ forgotPassword: true }}
			Link={({ href, className, children }) => (
				<Link className={className} to={href}>
					{children}
				</Link>
			)}
			localization={localization}
			navigate={navigateTo}
			redirectTo={redirectTo}
			replace={replaceTo}
			signUp={{ fields: ["name"] }}
			social={social}
		>
			<main className="relative grid min-h-dvh bg-paper px-4 pt-[calc(4.5rem+env(safe-area-inset-top))] pb-10 font-sans text-ink sm:px-6">
				<div className="absolute inset-x-4 top-[calc(0.75rem+env(safe-area-inset-top))] flex items-center justify-between sm:inset-x-6">
					<span className="flex items-center gap-2.5 lg:invisible">
						<img
							alt=""
							className="size-9 object-contain"
							height={36}
							src={logoMarkUrl}
							width={36}
						/>
						<span className="text-lg font-semibold tracking-[-0.02em]">
							CommentVia
						</span>
					</span>
					<LanguageSwitcher />
				</div>
				<div className="mx-auto grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[1fr_minmax(0,440px)] lg:gap-16">
					<section className="hidden flex-col gap-7 lg:flex">
						<div className="flex items-center gap-2.5">
							<img
								alt=""
								className="size-10 object-contain"
								height={40}
								src={logoMarkUrl}
								width={40}
							/>
							<span className="text-xl font-semibold tracking-[-0.02em]">
								CommentVia
							</span>
						</div>
						<h1 className="text-[clamp(2.4rem,4.4vw,3.6rem)] leading-[1.02] font-[760] tracking-[-0.035em]">
							{t("auth.title")}
						</h1>
						<ul className="grid gap-3">
							{(["one", "two", "three"] as const).map((point) => (
								<li
									className="flex items-start gap-3 text-base leading-7 text-ink"
									key={point}
								>
									<span
										aria-hidden
										className="mt-2.5 size-2 shrink-0 rounded-full bg-brand-fill"
									/>
									{t(`auth.points.${point}`)}
								</li>
							))}
						</ul>
						<p className="w-fit rounded-full bg-brand-soft px-3.5 py-1.5 text-sm font-medium text-ink">
							{t("auth.trial")}
						</p>
					</section>
					<section className="mx-auto grid w-full max-w-[440px] gap-4">
						<AuthView
							classNames={{
								base: "rounded-[20px] border-transparent bg-raised shadow-[0_1px_0_rgb(20_18_24/.04),0_18px_40px_-18px_rgb(20_18_24/.18)] dark:border-line dark:shadow-none",
								title: "text-2xl font-[720] tracking-[-0.025em] text-ink",
								description: "text-ink-muted",
								footerLink: "text-brand",
								form: {
									input: "h-11 rounded-[12px] border-line bg-paper text-base",
									primaryButton:
										"h-11 rounded-[12px] bg-brand-fill text-[15px] font-semibold text-on-accent hover:bg-brand-fill/90",
									providerButton: "h-11 rounded-[12px]",
									outlineButton: "rounded-[12px]",
									secondaryButton: "rounded-[12px]",
									forgotPasswordLink: "text-brand",
								},
							}}
							pathname={location.pathname}
							redirectTo={redirectTo}
							socialLayout="vertical"
							view={view}
							localization={localization}
						/>
						<p className="text-center text-sm text-ink-muted lg:hidden">
							{t("auth.trial")}
						</p>
					</section>
				</div>
				<Toaster />
			</main>
		</AuthUIProvider>
	);
}
