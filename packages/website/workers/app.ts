/**
 * Worker `commentvia-web`: the Vite static site is served by the assets binding (wrangler.jsonc). This code answers
 * `/healthz` and turns the assets' 307 trailing-slash redirect (`/en` -> `/en/`) into the 308 Cloudflare Pages sent. Health answers the kit contract (`product`, `env`, `release`) so the deploy
 * script can see which release is live and poll a new version before it takes traffic.
 */
export type Env = {
	ASSETS: { fetch: (request: Request) => Promise<Response> };
	APP_ENV?: string;
	APP_RELEASE?: string;
	CF_VERSION_METADATA?: { id: string };
};

export function healthz(env: Env): Response {
	return Response.json(
		{
			ok: true,
			product: "commentvia",
			env: env.APP_ENV ?? "development",
			release: env.APP_RELEASE ?? "dev",
			version: env.CF_VERSION_METADATA?.id,
		},
		{
			headers: {
				"cache-control": "no-store",
				...(env.APP_ENV === "production"
					? {}
					: { "x-robots-tag": "noindex, nofollow" }),
			},
		},
	);
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		if (new URL(request.url).pathname === "/healthz") {
			return healthz(env);
		}
		const response = await env.ASSETS.fetch(request);
		const permanent =
			response.status === 307 && response.headers.has("location");
		const type = response.headers.get("content-type") ?? "";
		// Pages sent `charset=utf-8` on pages and text files; the assets binding does not.
		const charset = /^text\/(html|plain)$/.test(type);
		if (env.APP_ENV === "production" && !permanent && !charset) {
			return response;
		}
		const out = new Response(response.body, {
			headers: response.headers,
			status: permanent ? 308 : response.status,
		});
		if (charset) {
			out.headers.set("content-type", `${type}; charset=utf-8`);
		}
		if (env.APP_ENV !== "production") {
			// Previews are never indexed.
			out.headers.set("x-robots-tag", "noindex, nofollow");
		}
		return out;
	},
};
