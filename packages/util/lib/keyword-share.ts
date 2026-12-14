/**
 * Keyword Checker share links: the checker state lives in the URL hash as versioned base64url JSON, so nothing is
 * sent to a server. Encoding drops comment lines from the end until the hash fits `KEYWORD_SHARE_MAX_CHARS`.
 */
import { z } from "zod";

export const KEYWORD_SHARE_VERSION = 1;
/** Max length of the encoded hash (without `#`). */
export const KEYWORD_SHARE_MAX_CHARS = 2048;
const MAX_KEYWORDS = 20;
const MAX_KEYWORD_CHARS = 60;
const MAX_LINES = 200;
const MAX_LINE_CHARS = 300;

export interface KeywordShareState {
  keywords: string[];
  comments: string[];
  ignoreAccents: boolean;
  allowTypos: boolean;
}

/** Wire format: short keys keep links short. */
const wireSchema = z.object({
  v: z.literal(KEYWORD_SHARE_VERSION),
  k: z.array(z.string().max(MAX_KEYWORD_CHARS)).max(MAX_KEYWORDS),
  c: z.array(z.string().max(MAX_LINE_CHARS)).max(MAX_LINES),
  a: z.boolean(),
  t: z.boolean(),
});

const toBase64Url = (text: string) => {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromBase64Url = (value: string) => {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
};

const clean = (values: readonly string[], maxItems: number, maxChars: number) =>
  values
    .map((value) => Array.from(value).slice(0, maxChars).join(""))
    .filter((value) => value.trim().length > 0)
    .slice(0, maxItems);

/** State -> hash (no `#`), always <= `KEYWORD_SHARE_MAX_CHARS`; `truncated` when comment lines were dropped. */
export const encodeKeywordShare = (state: KeywordShareState): { hash: string; truncated: boolean } => {
  const keywords = clean(state.keywords, MAX_KEYWORDS, MAX_KEYWORD_CHARS);
  const comments = clean(state.comments, MAX_LINES, MAX_LINE_CHARS);
  let truncated = comments.length < state.comments.filter((line) => line.trim()).length;
  for (let count = comments.length; count >= 0; count--) {
    const hash = toBase64Url(
      JSON.stringify({
        v: KEYWORD_SHARE_VERSION,
        k: keywords,
        c: comments.slice(0, count),
        a: state.ignoreAccents,
        t: state.allowTypos,
      }),
    );
    if (hash.length <= KEYWORD_SHARE_MAX_CHARS) return { hash, truncated: truncated || count < comments.length };
    truncated = true;
  }
  // Keywords alone are bounded (20 x 60 chars) but multi-byte text can still exceed the cap: keep what fits.
  for (let count = keywords.length - 1; count >= 0; count--) {
    const hash = toBase64Url(
      JSON.stringify({
        v: KEYWORD_SHARE_VERSION,
        k: keywords.slice(0, count),
        c: [],
        a: state.ignoreAccents,
        t: state.allowTypos,
      }),
    );
    if (hash.length <= KEYWORD_SHARE_MAX_CHARS) return { hash, truncated: true };
  }
  return { hash: "", truncated: true };
};

/** Hash (with or without `#`) -> state, or null for anything malformed, oversized or from an unknown version. */
export const decodeKeywordShare = (hash: string | null | undefined): KeywordShareState | null => {
  if (!hash) return null;
  const value = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!value || value.length > KEYWORD_SHARE_MAX_CHARS || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const parsed = wireSchema.safeParse(JSON.parse(fromBase64Url(value)));
    if (!parsed.success) return null;
    const { k, c, a, t } = parsed.data;
    return { keywords: k, comments: c, ignoreAccents: a, allowTypos: t };
  } catch {
    return null;
  }
};
