/**
 * The ONE Polar client: plain `fetch` (no SDK) to `polarApiBase()` with the org access token and the pinned
 * `Polar-Version`. Any failure (no token, network, non-2xx, unexpected body) is a `PolarError`; callers turn it into
 * the typed `billing_unavailable`. Only the status is logged, never a body (it can hold emails).
 */
import { POLAR_API_VERSION, polarApiBase } from "./billing-config";

export class PolarError extends Error {
	constructor(
		readonly step: string,
		readonly status: number | null,
	) {
		super(`polar ${step} failed${status === null ? "" : ` (${status})`}`);
		this.name = "PolarError";
	}
}

export const polarConfigured = () => Boolean(process.env.POLAR_ACCESS_TOKEN);

const post = async <T>(
	step: string,
	path: string,
	body: unknown,
): Promise<T> => {
	const token = process.env.POLAR_ACCESS_TOKEN;
	if (!token) throw new PolarError(step, null);
	let response: Response;
	try {
		response = await fetch(`${polarApiBase()}${path}`, {
			method: "POST",
			headers: {
				accept: "application/json",
				authorization: `Bearer ${token}`,
				"content-type": "application/json",
				"polar-version": POLAR_API_VERSION,
			},
			body: JSON.stringify(body),
		});
	} catch {
		throw new PolarError(step, null);
	}
	if (!response.ok) {
		console.warn(`polar ${step}: HTTP ${response.status}`);
		throw new PolarError(step, response.status);
	}
	const payload = (await response.json().catch(() => null)) as T | null;
	if (!payload) throw new PolarError(step, response.status);
	return payload;
};

export type CheckoutRequest = {
	productId: string;
	userId: string;
	email: string;
	successUrl: string;
	returnUrl: string;
	metadata: Record<string, string>;
};

/** `POST /checkouts/`: a hosted checkout for one product, tied to our user id (`external_customer_id`). */
export const createCheckout = async (input: CheckoutRequest) => {
	const checkout = await post<{ url?: string }>("checkout", "/checkouts/", {
		products: [input.productId],
		external_customer_id: input.userId,
		customer_email: input.email,
		success_url: input.successUrl,
		return_url: input.returnUrl,
		metadata: input.metadata,
	});
	if (!checkout.url) throw new PolarError("checkout", null);
	return { url: checkout.url };
};

/** `POST /customer-sessions/`: a customer portal link (manage billing, cancel) for our user's Polar customer. */
export const createPortalSession = async (input: {
	customerId: string | null;
	userId: string;
	returnUrl: string;
}) => {
	const session = await post<{ customer_portal_url?: string }>(
		"portal",
		"/customer-sessions/",
		input.customerId
			? { customer_id: input.customerId, return_url: input.returnUrl }
			: { external_customer_id: input.userId, return_url: input.returnUrl },
	);
	if (!session.customer_portal_url) throw new PolarError("portal", null);
	return { url: session.customer_portal_url };
};
