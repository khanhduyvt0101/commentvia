import { expect, test } from "bun:test";
import worker, { type Env } from "../workers/app.ts";

// Essential flow: health of the website Worker (the deploy script reads `release` from it and polls a new version).
const env = (APP_ENV: string): Env => ({
	ASSETS: { fetch: async () => new Response("asset", { status: 200 }) },
	APP_ENV,
	APP_RELEASE: "abc1234",
});

test("/healthz names product, env and release", async () => {
	const response = await worker.fetch(
		new Request("https://commentvia.com/healthz"),
		env("production"),
	);
	expect(response.status).toBe(200);
	expect(await response.json()).toMatchObject({
		ok: true,
		product: "commentvia",
		env: "production",
		release: "abc1234",
	});
	expect(response.headers.get("x-robots-tag")).toBeNull();
});

test("other paths come from the assets; previews are noindex", async () => {
	const live = await worker.fetch(
		new Request("https://commentvia.com/en/"),
		env("production"),
	);
	expect(await live.text()).toBe("asset");
	expect(live.headers.get("x-robots-tag")).toBeNull();
	const preview = await worker.fetch(
		new Request("https://x.workers.dev/en/"),
		env("preview"),
	);
	expect(preview.headers.get("x-robots-tag")).toBe("noindex, nofollow");
});

test("the trailing-slash redirect is permanent, like Pages", async () => {
	const response = await worker.fetch(
		new Request("https://commentvia.com/en"),
		{
			...env("production"),
			ASSETS: {
				fetch: async () =>
					new Response(null, { status: 307, headers: { location: "/en/" } }),
			},
		},
	);
	expect(response.status).toBe(308);
	expect(response.headers.get("location")).toBe("/en/");
});

test("pages and text files carry charset=utf-8, like Pages", async () => {
	const response = await worker.fetch(
		new Request("https://commentvia.com/en/"),
		{
			...env("production"),
			ASSETS: {
				fetch: async () =>
					new Response("<html>", { headers: { "content-type": "text/html" } }),
			},
		},
	);
	expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
});
