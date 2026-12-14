import { orpc } from "@commentvia/api-client/orpc";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { KeywordList } from "@/components/rule-card";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Placeholder for the rule editor (`/rules/new`, `/rules/:id`); T7-G2 replaces this file. Until then an existing
 * rule is shown read-only from `rule.get`.
 */
export default function RuleEditorPlaceholder() {
	const { t } = useTranslation();
	const { id } = useParams();
	const rule = useQuery({
		queryKey: ["rule", "get", id],
		queryFn: () => orpc.rule.get({ id: id as string }),
		enabled: Boolean(id),
	});

	return (
		<>
			<Link
				className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-brand"
				to="/rules"
				viewTransition
			>
				<ArrowLeft aria-hidden className="size-4 rtl:rotate-180" />
				{t("rulesList.title")}
			</Link>
			<section className="cv-card flex flex-col gap-4 p-5 sm:p-7">
				{!id ? (
					<>
						<h1 className="text-2xl font-[680] tracking-[-0.025em] text-ink">
							{t("shell.newRule")}
						</h1>
						<p className="text-sm text-ink-muted">{t("editor.placeholder")}</p>
					</>
				) : rule.data ? (
					<>
						<h1
							className="text-2xl font-[680] tracking-[-0.025em] text-ink"
							style={{ viewTransitionName: `rule-${rule.data.id}` }}
						>
							{rule.data.name}
						</h1>
						<KeywordList keywords={rule.data.keywords} max={20} />
						<p className="rounded-2xl bg-paper p-4 text-sm text-ink ring-1 ring-line">
							{rule.data.dmMessage}
						</p>
						<p className="truncate text-sm text-brand">{rule.data.dmLink}</p>
						<p className="text-sm text-ink-muted">{t("editor.placeholder")}</p>
					</>
				) : rule.isError ? (
					<p className="text-sm text-fail-ink">{t("common.loadError")}</p>
				) : (
					<>
						<Skeleton className="h-8 w-1/2" />
						<Skeleton className="h-6 w-1/3" />
						<Skeleton className="h-16 w-full" />
					</>
				)}
			</section>
		</>
	);
}
