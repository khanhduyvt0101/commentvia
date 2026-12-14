/**
 * Forgiving keyword matcher (design-spec §6.3). Pure: the server, the app's live tester and the website's Keyword
 * Checker all run this one function, so a comment matches (or not) the same way everywhere.
 *
 * Offsets (`start`, `end`) index the ORIGINAL comment string (UTF-16 code units, `end` exclusive), so a UI can wrap
 * `comment.slice(start, end)` in a `<mark>`.
 */

export type MatchKind = "exact" | "accent" | "typo";

export interface MatchOptions {
  /** Keywords in priority order: the first keyword that matches wins. */
  keywords: readonly string[];
  /** "Ignore accents": only used for keywords that themselves have no diacritics. Default true. */
  ignoreAccents?: boolean;
  /** "Allow small typos": only used for Latin keywords of 5+ letters. Default true. */
  allowTypos?: boolean;
  /** BCP 47 locale of the rule for case folding (`tr` folds `I` to `ı`). Default: locale-independent. */
  locale?: string;
}

export interface CommentMatch {
  kind: MatchKind;
  /** The keyword as the creator typed it. */
  keyword: string;
  start: number;
  end: number;
}

/** A normalized string plus, per UTF-16 unit, the original span it came from. */
interface Mapped {
  text: string;
  from: number[];
  to: number[];
}

const TYPO_MIN_LETTERS = 5;

/** Scripts without spaces between words: matched as substrings. */
const NO_SPACE_SCRIPT =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** Scripts whose combining marks are accents (folding them is safe). Indic vowel signs are not accents. */
const FOLDABLE_LETTER = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Arabic}\p{Script=Hebrew}]/u;
const LETTER_GLOBAL = /\p{L}/gu;
const LATIN_LETTER = /\p{Script=Latin}/u;
const WORD_CHAR = /[\p{L}\p{N}]/u;
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u;
const MARKS = /\p{M}/gu;
const MARK = /\p{M}/u;

let graphemes: Intl.Segmenter | undefined;
const wordSegmenters = new Map<string, Intl.Segmenter>();

const graphemeSegmenter = () => {
  graphemes ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return graphemes;
};

const wordSegmenter = (locale: string | undefined) => {
  const key = locale ?? "";
  let segmenter = wordSegmenters.get(key);
  if (!segmenter) {
    segmenter = new Intl.Segmenter(locale, { granularity: "word" });
    wordSegmenters.set(key, segmenter);
  }
  return segmenter;
};

const lower = (value: string, locale: string | undefined) => {
  if (!locale) return value.toLowerCase();
  try {
    return value.toLocaleLowerCase(locale);
  } catch {
    return value.toLowerCase();
  }
};

/** Removes combining marks and maps `đ` to `d` (Vietnamese). Input is already lower case. */
const foldAccents = (value: string) => value.normalize("NFD").replace(MARKS, "").replace(/đ/g, "d").normalize("NFC");

/**
 * NFKC + case fold per grapheme; emoji, punctuation, symbols and whitespace become one space; spaces collapse.
 * With `fold`, accents are removed as well.
 */
const normalize = (input: string, locale: string | undefined, fold: boolean): Mapped => {
  const out: Mapped = { text: "", from: [], to: [] };
  let pendingSpace = false;
  for (const { segment, index } of graphemeSegmenter().segment(input)) {
    const end = index + segment.length;
    if (EMOJI.test(segment) || !WORD_CHAR.test(segment)) {
      pendingSpace = out.text.length > 0;
      continue;
    }
    let value = lower(segment.normalize("NFKC"), locale);
    if (fold) value = foldAccents(value);
    // NFKC can expand a grapheme into several words ("㍿" -> "株式会社", "½" -> "1⁄2"): keep only word chars.
    for (const char of value) {
      if (!WORD_CHAR.test(char) && !MARK.test(char)) {
        pendingSpace = out.text.length > 0;
        continue;
      }
      if (pendingSpace) {
        out.text += " ";
        out.from.push(index);
        out.to.push(index);
        pendingSpace = false;
      }
      for (let i = 0; i < char.length; i++) {
        out.from.push(index);
        out.to.push(end);
      }
      out.text += char;
    }
  }
  return out;
};

interface Token {
  value: string;
  start: number;
  end: number;
}

const tokenize = (mapped: Mapped, locale: string | undefined): Token[] => {
  const tokens: Token[] = [];
  for (const part of wordSegmenter(locale).segment(mapped.text)) {
    if (part.isWordLike === false || !WORD_CHAR.test(part.segment)) continue;
    tokens.push({ value: part.segment, start: part.index, end: part.index + part.segment.length });
  }
  return tokens;
};

const span = (mapped: Mapped, start: number, end: number) => ({
  start: mapped.from[start] ?? 0,
  end: mapped.to[end - 1] ?? 0,
});

/** Optimal string alignment distance capped at 2 (we only care about "0, 1 or more"). */
export const damerauLevenshtein = (a: string, b: string): number => {
  const x = Array.from(a);
  const y = Array.from(b);
  if (Math.abs(x.length - y.length) > 1) return 2;
  const rows: number[][] = [];
  for (let i = 0; i <= x.length; i++) {
    rows.push([i]);
    for (let j = 1; j <= y.length; j++) rows[i]?.push(i === 0 ? j : 0);
  }
  for (let i = 1; i <= x.length; i++) {
    const row = rows[i] as number[];
    const prev = rows[i - 1] as number[];
    for (let j = 1; j <= y.length; j++) {
      const cost = x[i - 1] === y[j - 1] ? 0 : 1;
      let best = Math.min((prev[j] as number) + 1, (row[j - 1] as number) + 1, (prev[j - 1] as number) + cost);
      if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) {
        best = Math.min(best, (rows[i - 2]?.[j - 2] as number) + 1);
      }
      row[j] = best;
    }
  }
  return Math.min(rows[x.length]?.[y.length] as number, 2);
};

interface PreparedKeyword {
  raw: string;
  /** Normalized, space-separated words. */
  words: string[];
  joined: string;
  substring: boolean;
  latin: boolean;
  foldable: boolean;
  hasDiacritics: boolean;
  letters: number;
}

const prepareKeyword = (raw: string, locale: string | undefined): PreparedKeyword | null => {
  const joined = normalize(raw, locale, false).text;
  if (!joined) return null;
  const letters = joined.match(LETTER_GLOBAL) ?? [];
  return {
    raw,
    words: joined.split(" "),
    joined,
    substring: NO_SPACE_SCRIPT.test(joined),
    latin: letters.length > 0 && letters.every((char) => LATIN_LETTER.test(char)),
    foldable: letters.length > 0 && letters.every((char) => FOLDABLE_LETTER.test(char)),
    hasDiacritics: foldAccents(joined) !== joined,
    letters: letters.length,
  };
};

/** Does the token run starting at `at` equal the keyword's words (last word may carry a Latin plural)? */
const matchesWords = (tokens: Token[], at: number, words: string[], plural: boolean) => {
  for (let k = 0; k < words.length; k++) {
    const token = tokens[at + k]?.value;
    const word = words[k] as string;
    if (token === undefined) return false;
    if (token === word) continue;
    const last = k === words.length - 1;
    if (last && plural && (token === `${word}s` || token === `${word}es`)) continue;
    return false;
  }
  return true;
};

const findWords = (mapped: Mapped, tokens: Token[], keyword: PreparedKeyword) => {
  for (let i = 0; i + keyword.words.length <= tokens.length; i++) {
    if (matchesWords(tokens, i, keyword.words, keyword.latin)) {
      const last = tokens[i + keyword.words.length - 1] as Token;
      return span(mapped, (tokens[i] as Token).start, last.end);
    }
  }
  return null;
};

const findSubstring = (mapped: Mapped, keyword: string) => {
  const at = mapped.text.indexOf(keyword);
  return at < 0 ? null : span(mapped, at, at + keyword.length);
};

const findTypo = (mapped: Mapped, tokens: Token[], keyword: string) => {
  const first = Array.from(keyword)[0];
  for (const token of tokens) {
    if (Array.from(token.value)[0] !== first) continue;
    if (damerauLevenshtein(token.value, keyword) === 1) return span(mapped, token.start, token.end);
  }
  return null;
};

/** Emoji-only keywords ("🔥") have nothing left after normalization: match them literally. */
const findLiteral = (comment: string, keyword: string) => {
  const needle = keyword.trim();
  const at = needle ? comment.indexOf(needle) : -1;
  return at < 0 ? null : { start: at, end: at + needle.length };
};

/**
 * Finds the first keyword (in keyword order) that the comment contains. Per keyword: exact (whole words, Latin plural
 * `s`/`es`, substring for CJK/Thai), then accent-insensitive, then one typo. Returns null when nothing matches.
 */
export const matchComment = (comment: string, options: MatchOptions): CommentMatch | null => {
  const { locale } = options;
  const ignoreAccents = options.ignoreAccents ?? true;
  const allowTypos = options.allowTypos ?? true;
  let plain: Mapped | undefined;
  let plainTokens: Token[] | undefined;
  let folded: Mapped | undefined;
  let foldedTokens: Token[] | undefined;

  for (const raw of options.keywords) {
    const keyword = prepareKeyword(raw, locale);
    if (!keyword) {
      const literal = findLiteral(comment, raw);
      if (literal) return { kind: "exact", keyword: raw, ...literal };
      continue;
    }
    plain ??= normalize(comment, locale, false);
    plainTokens ??= tokenize(plain, locale);

    const exact = keyword.substring ? findSubstring(plain, keyword.joined) : findWords(plain, plainTokens, keyword);
    if (exact) return { kind: "exact", keyword: raw, ...exact };

    const canFold = ignoreAccents && keyword.foldable && !keyword.hasDiacritics;
    if (canFold) {
      folded ??= normalize(comment, locale, true);
      foldedTokens ??= tokenize(folded, locale);
      const accent = findWords(folded, foldedTokens, keyword);
      if (accent) return { kind: "accent", keyword: raw, ...accent };
    }

    const canTypo = allowTypos && keyword.latin && keyword.words.length === 1 && keyword.letters >= TYPO_MIN_LETTERS;
    if (canTypo) {
      const typo =
        findTypo(plain, plainTokens, keyword.joined) ??
        (canFold && folded && foldedTokens ? findTypo(folded, foldedTokens, keyword.joined) : null);
      if (typo) return { kind: "typo", keyword: raw, ...typo };
    }
  }
  return null;
};

/** What the rule editor shows next to the option toggles (spec §5.5 defaults). */
export const keywordCapabilities = (keyword: string, locale?: string) => {
  const prepared = prepareKeyword(keyword, locale);
  return {
    accentFoldable: Boolean(prepared?.foldable && !prepared.hasDiacritics),
    typoTolerant: Boolean(prepared?.latin && prepared.words.length === 1 && prepared.letters >= TYPO_MIN_LETTERS),
    substring: Boolean(prepared?.substring),
  };
};
