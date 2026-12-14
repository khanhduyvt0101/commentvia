import type { ParseKeys, TFunction } from "i18next";

/**
 * A translation key computed at run time (status, reason, ETA codes from `lib/format.ts`). The typed `t` only
 * accepts literal keys; every computed key is listed in `i18next.config.ts` `preservePatterns` so extraction keeps it.
 */
export const dynKey = (key: string) => key as ParseKeys;

/** `t` for a computed key with interpolation values (the typed overloads cannot infer options for a key union). */
export const tDyn = (
	t: TFunction,
	key: string,
	options: Record<string, unknown>,
): string =>
	(t as unknown as (key: string, options: Record<string, unknown>) => string)(
		key,
		options,
	);
