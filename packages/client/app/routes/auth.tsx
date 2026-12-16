import type { PlatformReadiness } from "@commentvia/api-client";
import { orpc } from "@commentvia/api-client/orpc";
import { useTranslation } from "react-i18next";
import { useLoaderData, useLocation, useParams } from "react-router";
import { Toaster } from "sonner";
import logoMarkUrl from "@/assets/commentvia-mark.png";
import { AuthCard, type SocialProvider } from "@/components/auth-forms";
import { LanguageSwitcher } from "@/components/language-switcher";
import { parseAuthView, safeRedirectTo } from "@/lib/auth-flow";

export async function clientLoader() {
	return orpc.platformReadiness();
}

export default function AuthRoute() {
	const location = useLocation();
	const params = useParams();
	const readiness = useLoaderData() as PlatformReadiness;
	const { t } = useTranslation();
	const view = parseAuthView(params.view);
	const redirectTo = safeRedirectTo(
		new URLSearchParams(location.search).get("redirectTo"),
	);
	const socialProviders: SocialProvider[] = [];

	if (readiness.google.enabled) {
		socialProviders.push("google");
	}

	if (readiness.meta.enabled) {
		socialProviders.push("facebook");
	}

	const scopesFor = (provider: SocialProvider) =>
		provider === "google"
			? readiness.google.scopes.map((scope) => scope.name)
			: ["email", "public_profile"];

	return (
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
					<AuthCard
						redirectTo={redirectTo}
						scopesFor={scopesFor}
						socialProviders={socialProviders}
						view={view}
					/>
					<p className="text-center text-sm text-ink-muted lg:hidden">
						{t("auth.trial")}
					</p>
				</section>
			</div>
			<Toaster />
		</main>
	);
}
