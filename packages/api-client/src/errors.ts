import { type AppErrorCode, appErrors } from "@commentvia/contract";
import { ORPCError } from "@orpc/client";

/**
 * The typed app error behind a failed call (`rule_limit`, `pro_required`, `not_connected`, `connection_expired`,
 * `instagram_error`), or undefined for anything else (network, 401, validation, ...).
 * Example: `const e = appErrorOf(error); if (e?.code === "rule_limit") openUpgradeCard(e.data)`.
 */
export const appErrorOf = (
	error: unknown,
):
	| { code: AppErrorCode; message: string; data: Record<string, unknown> }
	| undefined => {
	if (!(error instanceof ORPCError) || !(error.code in appErrors)) {
		return undefined;
	}
	return {
		code: error.code as AppErrorCode,
		message: error.message,
		data: (error.data ?? {}) as Record<string, unknown>,
	};
};
