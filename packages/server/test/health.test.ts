import { expect, test } from "bun:test";
import { handleRequest } from "../src/app";

// Essential flow: health. `/health` is what the Docker HEALTHCHECK and Dokploy poll (shape unchanged); `/healthz` is
// the kit contract with the database check.
test("/health answers the old payload", async () => {
	const response = await handleRequest(new Request("http://api.test/health"));
	expect(response.status).toBe(200);
	expect(await response.json()).toEqual({
		ok: true,
		service: "commentvia-api",
	});
});

test("/healthz is 200 with the database check", async () => {
	const response = await handleRequest(new Request("http://api.test/healthz"));
	expect(response.status).toBe(200);
	expect(await response.json()).toMatchObject({
		ok: true,
		product: "commentvia",
		database: "ok",
	});
});

test("/healthz is 503 when Postgres is unreachable", () => {
	const child = Bun.spawnSync(
		[
			process.execPath,
			"-e",
			'const { healthzResponse } = await import("./src/healthz"); const r = await healthzResponse(); console.log(r.status, (await r.json()).database); process.exit(0);',
		],
		{
			cwd: `${import.meta.dir}/..`,
			env: {
				...process.env,
				DATABASE_URL: "postgres://commentvia@127.0.0.1:1/none",
			},
			stdout: "pipe",
			stderr: "pipe",
		},
	);
	expect(child.stdout.toString().trim()).toBe("503 unreachable");
});

test("unknown paths answer the JSON 404", async () => {
	const response = await handleRequest(new Request("http://api.test/nope"));
	expect(response.status).toBe(404);
	expect(await response.json()).toEqual({ error: "Not found" });
});
