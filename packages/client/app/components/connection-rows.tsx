import type { PlatformReadiness } from "@commentvia/api-client";
import { CheckCircle2, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type Scope = PlatformReadiness["google"]["scopes"][number];

export function StatusBadge({ enabled }: { enabled: boolean }) {
	return (
		<Badge variant={enabled ? "secondary" : "outline"}>
			{enabled ? (
				<CheckCircle2 data-icon="inline-start" />
			) : (
				<TriangleAlert data-icon="inline-start" />
			)}
			{enabled ? "Configured" : "Needs credentials"}
		</Badge>
	);
}

export function ScopeList({ scopes }: { scopes: Scope[] }) {
	return (
		<div className="grid gap-2">
			{scopes.map((scope) => (
				<div className="rounded-lg border bg-background p-3" key={scope.name}>
					<div className="flex flex-wrap items-center gap-2">
						<code className="rounded bg-muted px-1.5 py-0.5 text-xs">
							{scope.name}
						</code>
						{scope.required ? <Badge variant="outline">Required</Badge> : null}
					</div>
					<p className="mt-2 text-xs leading-5 text-muted-foreground">
						{scope.reason}
					</p>
				</div>
			))}
		</div>
	);
}

export function UrlRow({ label, value }: { label: string; value: string }) {
	return (
		<div className="grid gap-1 rounded-lg bg-muted/50 p-3">
			<p className="text-xs font-medium text-muted-foreground">{label}</p>
			<code className="break-all text-xs">{value}</code>
		</div>
	);
}
