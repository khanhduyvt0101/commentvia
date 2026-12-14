import { authClient } from "@commentvia/api-client/auth";
import { useTranslation } from "react-i18next";
import { Link, redirect } from "react-router";
import { Logo } from "@/components/app-nav";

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

/** Placeholder for onboarding (spec §5.1; T7-G3 replaces this file): the two first steps as links. */
export default function OnboardingPlaceholder() {
	const { t } = useTranslation();
	return (
		<main className="grid min-h-dvh place-items-center bg-paper px-5 py-10 text-ink">
			<div className="flex w-full max-w-md flex-col gap-6">
				<Logo />
				<h1 className="text-[clamp(2rem,6vw,2.6rem)] leading-[1.05] font-[760] tracking-[-0.035em]">
					{t("onboarding.title")}
				</h1>
				<ol className="flex flex-col gap-3">
					<li>
						<Link
							className="cv-card flex items-center gap-3 p-4 font-semibold"
							to="/connections"
							viewTransition
						>
							<span className="grid size-8 place-items-center rounded-full bg-brand-fill text-sm text-on-accent">
								1
							</span>
							{t("onboarding.connect")}
						</Link>
					</li>
					<li>
						<Link
							className="cv-card flex items-center gap-3 p-4 font-semibold"
							to="/rules/new"
							viewTransition
						>
							<span className="grid size-8 place-items-center rounded-full bg-brand-soft text-sm text-ink">
								2
							</span>
							{t("onboarding.rule")}
						</Link>
					</li>
				</ol>
				<Link
					className="text-sm font-semibold text-brand"
					to="/"
					viewTransition
				>
					{t("onboarding.skip")}
				</Link>
			</div>
		</main>
	);
}
