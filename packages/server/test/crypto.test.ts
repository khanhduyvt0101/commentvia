import { expect, test } from "bun:test";
import { randomBytes } from "node:crypto";
import { decryptToken, encryptToken, getTokenKey } from "../src/crypto";

// Data safety: Instagram tokens are stored AES-256-GCM encrypted; a wrong key or a tampered value never decrypts.
const key = randomBytes(32);

test("round-trip, a fresh IV each time, no clear text in the stored value", () => {
	const token = "IGAAT-example-long-lived-token";
	const first = encryptToken(token, key);
	const second = encryptToken(token, key);
	expect(first).not.toBe(second);
	expect(first).not.toContain(token);
	expect(first.startsWith("v1:")).toBe(true);
	expect(decryptToken(first, key)).toBe(token);
	expect(decryptToken(second, key)).toBe(token);
});

test("a wrong key or a tampered value throws", () => {
	const stored = encryptToken("secret-token", key);
	expect(() => decryptToken(stored, randomBytes(32))).toThrow();
	const raw = Buffer.from(stored.slice(3), "base64");
	raw[raw.length - 20] = (raw[raw.length - 20] ?? 0) ^ 1;
	expect(() => decryptToken(`v1:${raw.toString("base64")}`, key)).toThrow();
	expect(() => decryptToken("v2:abc", key)).toThrow();
});

test("the env key must be base64 of exactly 32 bytes", () => {
	expect(getTokenKey(undefined)).toBeUndefined();
	expect(getTokenKey(randomBytes(16).toString("base64"))).toBeUndefined();
	expect(getTokenKey(key.toString("base64"))?.equals(key)).toBe(true);
});
