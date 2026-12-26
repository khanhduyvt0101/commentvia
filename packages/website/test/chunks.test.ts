import { expect, test } from "bun:test";
import { loadChunk, recoverFromChunkError } from "../src/lib/chunks";

// COMMENTVIA-6: a language chunk that did not arrive stopped the page from starting.
const missing = new TypeError(
	"Failed to fetch dynamically imported module: https://commentvia.com/assets/translation-x.js",
);

function tab({ reachable = true, storage = true } = {}) {
	const saved = new Map<string, string>();
	const state = { reloads: 0, now: 1_000_000 };
	const env = {
		storage: () => {
			if (!storage) throw new Error("blocked");
			return {
				getItem: (key: string) => saved.get(key) ?? null,
				setItem: (key: string, value: string) => void saved.set(key, value),
			};
		},
		reachable: async () => reachable,
		reload: () => {
			state.reloads++;
		},
		now: () => state.now,
	};
	return { env, state };
}

test("a chunk that arrives on a later try loads; another error is thrown at once", async () => {
	let calls = 0;
	const flaky = async () => {
		if (++calls < 3) throw missing;
		return "copy";
	};
	expect(await loadChunk(flaky, [0, 0])).toBe("copy");
	calls = 0;
	const broken = async () => {
		calls++;
		throw new Error("bug");
	};
	await expect(loadChunk(broken, [0, 0])).rejects.toThrow("bug");
	expect(calls).toBe(1);
});

test("reloads once, then the failure is real; never reloads offline, without storage or for another error", async () => {
	const { env, state } = tab();
	expect(await recoverFromChunkError(missing, env)).toBe("reloaded");
	state.now += 5_000;
	expect(await recoverFromChunkError(missing, env)).toBe("failed");
	expect(await recoverFromChunkError(new Error("bug"), env)).toBe("failed");
	expect(state.reloads).toBe(1);

	const offline = tab({ reachable: false });
	expect(await recoverFromChunkError(missing, offline.env)).toBe("offline");
	const blocked = tab({ storage: false });
	expect(await recoverFromChunkError(missing, blocked.env)).toBe("failed");
	expect(offline.state.reloads + blocked.state.reloads).toBe(0);
});
