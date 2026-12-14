import type { IgAccount } from "@commentvia/api-client";
import { CheckCircle2, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";

// Codes set by the API's `/meta/oauth/callback` redirect (`?provider=meta&error=<code>`).
const errorText: Record<string, string> = {
	not_configured: "Instagram connections are not available yet.",
	denied:
		"Instagram did not grant access. Try again and allow every permission.",
	invalid_request: "Instagram sent an incomplete answer. Please try again.",
	signed_out:
		"Your session ended during the connection. Sign in and try again.",
	invalid_state:
		"That connection link expired or was already used. Please try again.",
	account_in_use:
		"This Instagram account is already connected to another CommentVia account.",
	exchange_failed: "Instagram refused the connection. Please try again.",
	subscribe_failed:
		"Instagram did not turn on comment updates for this account. Please try again.",
};

const statusText: Record<IgAccount["status"], string> = {
	connected: "Connected",
	needs_reconnect: "Reconnect needed",
	disconnected: "Disconnected",
};

export function InstagramAccounts({
	accounts,
	error,
}: {
	accounts: IgAccount[];
	error?: string | null;
}) {
	return (
		<div className="grid gap-2">
			{error ? (
				<p
					className="flex items-center gap-2 rounded-lg border border-destructive/40 p-3 text-sm text-destructive"
					role="alert"
				>
					<TriangleAlert data-icon="inline-start" />
					{errorText[error] ??
						"The Instagram connection did not finish. Please try again."}
				</p>
			) : null}
			{accounts.map((account) => (
				<div
					className="flex items-center justify-between gap-3 rounded-lg border bg-background p-3"
					key={account.id}
				>
					<span className="font-medium text-sm">@{account.username}</span>
					<Badge
						variant={account.status === "connected" ? "secondary" : "outline"}
					>
						{account.status === "connected" ? (
							<CheckCircle2 data-icon="inline-start" />
						) : (
							<TriangleAlert data-icon="inline-start" />
						)}
						{statusText[account.status]}
					</Badge>
				</div>
			))}
		</div>
	);
}
