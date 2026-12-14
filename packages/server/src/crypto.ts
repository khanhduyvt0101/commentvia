/**
 * Encryption at rest for Instagram access tokens: AES-256-GCM with the key in env `COMMENTVIA_TOKEN_KEY` (base64,
 * 32 bytes; Keychain item `commentvia-token-key`, read by `host/run-api.sh`). Stored form: `v1:<base64 iv|data|tag>`.
 * Never log a token or the key.
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const VERSION = "v1";
const IV_BYTES = 12;
const TAG_BYTES = 16;

/** The token key from env, or undefined when it is missing or not 32 bytes (the Instagram connection is then off). */
export const getTokenKey = (
	raw = process.env.COMMENTVIA_TOKEN_KEY,
): Buffer | undefined => {
	if (!raw) {
		return undefined;
	}
	const key = Buffer.from(raw.trim(), "base64");
	return key.length === 32 ? key : undefined;
};

export const encryptToken = (plain: string, key: Buffer): string => {
	const iv = randomBytes(IV_BYTES);
	const cipher = createCipheriv("aes-256-gcm", key, iv);
	const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
	return `${VERSION}:${Buffer.concat([iv, data, cipher.getAuthTag()]).toString("base64")}`;
};

/** Throws when the value was tampered with or encrypted with another key. */
export const decryptToken = (stored: string, key: Buffer): string => {
	const [version, payload] = stored.split(":");
	if (version !== VERSION || !payload) {
		throw new Error("Unknown token format");
	}
	const raw = Buffer.from(payload, "base64");
	if (raw.length < IV_BYTES + TAG_BYTES) {
		throw new Error("Token payload too short");
	}
	const iv = raw.subarray(0, IV_BYTES);
	const tag = raw.subarray(raw.length - TAG_BYTES);
	const data = raw.subarray(IV_BYTES, raw.length - TAG_BYTES);
	const decipher = createDecipheriv("aes-256-gcm", key, iv);
	decipher.setAuthTag(tag);
	return Buffer.concat([decipher.update(data), decipher.final()]).toString(
		"utf8",
	);
};
