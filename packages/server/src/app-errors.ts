/**
 * Typed errors of the app procedures, thrown from server modules (not only handlers). Status and message come from
 * the contract's `appErrors`, so the client sees a defined error (`isDefinedError`) with a stable `code`.
 */
import {
	type AppErrorCode,
	appErrors,
	type ProFeature,
} from "@commentvia/contract";
import { ORPCError } from "@orpc/server";

type DataOf<C extends AppErrorCode> = (typeof appErrors)[C] extends {
	data: { _output: infer D };
}
	? D
	: undefined;

export const appError = <C extends AppErrorCode>(
	code: C,
	...data: DataOf<C> extends undefined ? [] : [DataOf<C>]
) =>
	new ORPCError(code, {
		status: appErrors[code].status,
		message: appErrors[code].message,
		data: data[0],
	});

export const proRequired = (feature: ProFeature, limit?: number) =>
	appError(
		"pro_required",
		limit === undefined ? { feature } : { feature, limit },
	);

export const notFound = (what: string) =>
	new ORPCError("NOT_FOUND", { message: `${what} not found.` });
