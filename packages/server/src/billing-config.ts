/**
 * Billing configuration (not secret): which Polar environment, its API base, the pinned API version and the product
 * id of each paid plan. Ids live in `_scratch/.../polar.md`; env `POLAR_PRODUCT_PRO_MONTHLY|PRO_YEARLY|
 * PRO_FOUNDING_YEARLY` override them. Secrets (`POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`) come from the login
 * Keychain via `host/run-api.sh`; without the token checkout answers `billing_unavailable`.
 */
import type { PaidPlanId } from "@commentvia/util";

/**
 * Every request sends `Polar-Version` (kit note `0.2.0-polar-api-version-pin`): Polar moves its default version each
 * quarter and removes old ones (404). The production webhook endpoint must name the same `api_version`.
 */
export const POLAR_API_VERSION = "2026-10";

export type PolarEnv = "production" | "sandbox";

const products: Record<PolarEnv, Record<PaidPlanId, string>> = {
	production: {
		pro_monthly: "34e0aaec-469d-46cd-ac3d-2cb2884109df",
		pro_yearly: "0a0dbdf5-2a48-4126-9721-b813c8a784a3",
		pro_founding_yearly: "f287cbe5-cee4-4b35-b394-f809f6d7e908",
	},
	sandbox: {
		pro_monthly: "fc0fac04-ffe4-42fd-a805-b66bdca80959",
		pro_yearly: "c15c5003-2a01-4fc1-8f94-03b9f1fbb048",
		pro_founding_yearly: "24c8cddd-4cae-46d7-be35-ee46be5bc79b",
	},
};

const apiBases: Record<PolarEnv, string> = {
	production: "https://api.polar.sh/v1",
	sandbox: "https://sandbox-api.polar.sh/v1",
};

const envOverrides: Record<PaidPlanId, string> = {
	pro_monthly: "POLAR_PRODUCT_PRO_MONTHLY",
	pro_yearly: "POLAR_PRODUCT_PRO_YEARLY",
	pro_founding_yearly: "POLAR_PRODUCT_PRO_FOUNDING_YEARLY",
};

/** `POLAR_ENV`, else production only when `APP_ENV=production` (dev and tests use the sandbox). */
export const polarEnv = (): PolarEnv => {
	const value = process.env.POLAR_ENV;
	if (value === "production" || value === "sandbox") return value;
	return process.env.APP_ENV === "production" ? "production" : "sandbox";
};

export const polarApiBase = () =>
	(process.env.POLAR_API_URL ?? apiBases[polarEnv()]).replace(/\/+$/, "");

export const productIdFor = (plan: PaidPlanId) =>
	process.env[envOverrides[plan]] || products[polarEnv()][plan];

/** Plan of a Polar product id (either environment or an env override), for webhook payloads. */
export const planForProduct = (
	productId: string | null | undefined,
): PaidPlanId | undefined => {
	if (!productId) return undefined;
	for (const plan of Object.keys(envOverrides) as PaidPlanId[]) {
		if (
			productId === process.env[envOverrides[plan]] ||
			productId === products.production[plan] ||
			productId === products.sandbox[plan]
		) {
			return plan;
		}
	}
	return undefined;
};
