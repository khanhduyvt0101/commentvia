import {
	decodeKeywordShare,
	encodeKeywordShare,
} from "@commentvia/util/keyword-share";
import { Link2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import emptyInboxUrl from "../assets/empty-inbox.avif";
import { fill, type WebsiteTranslation } from "../i18n";
import { CheckerResults, useMatches } from "../sections/checker-results";
import { signUpUrl } from "../site";
import "./keyword-checker-page.css";

const MAX_LINES = 200;
const MAX_KEYWORDS = 20;

/** /<lang>/keyword-checker/: the free tool (spec §3.5). State lives in the URL hash only; nothing is sent. */
export function KeywordCheckerPage({ t }: { t: WebsiteTranslation }) {
	const [keywords, setKeywords] = useState<string[]>([t.checker.defaultKeyword]);
	const [draft, setDraft] = useState("");
	const [text, setText] = useState(t.checker.samples.join("\n"));
	const [ignoreAccents, setIgnoreAccents] = useState(true);
	const [allowTypos, setAllowTypos] = useState(true);
	const [copied, setCopied] = useState(false);

	// A shared link restores its state after hydration (the prerendered page shows the defaults).
	useEffect(() => {
		const shared = decodeKeywordShare(window.location.hash);
		if (!shared) return;
		setKeywords(shared.keywords);
		setText(shared.comments.join("\n"));
		setIgnoreAccents(shared.ignoreAccents);
		setAllowTypos(shared.allowTypos);
	}, []);

	const comments = useMemo(
		() =>
			text
				.split("\n")
				.map((line) => line.trim())
				.filter(Boolean)
				.slice(0, MAX_LINES),
		[text],
	);
	const { results, matched } = useMatches({
		keywords,
		comments,
		ignoreAccents,
		allowTypos,
	});

	const addKeyword = (value: string) => {
		const keyword = value.trim().replace(/,$/, "").trim();
		if (keyword && !keywords.includes(keyword) && keywords.length < MAX_KEYWORDS) {
			setKeywords([...keywords, keyword]);
		}
		setDraft("");
	};

	const copyLink = async () => {
		const { hash } = encodeKeywordShare({
			keywords,
			comments,
			ignoreAccents,
			allowTypos,
		});
		window.history.replaceState(null, "", `#${hash}`);
		try {
			await navigator.clipboard.writeText(window.location.href);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 2000);
		} catch {
			// Clipboard blocked: the link is in the address bar.
		}
	};

	const empty = keywords.length === 0 || comments.length === 0;
	return (
		<main className="checker-page" id="top">
			<header className="checker-page-head">
				<h1>{t.checkerPage.title}</h1>
				<p className="section-body">{t.checkerPage.body}</p>
			</header>
			<div className="checker-page-grid">
				<div className="checker-inputs card">
					<div className="field">
						<label htmlFor="checker-keyword">{t.checkerPage.keywordsLabel}</label>
						<div className="chip-input">
							{keywords.map((keyword) => (
								<span className="keyword-chip" key={keyword}>
									{keyword}
									<button
										type="button"
										aria-label={fill(t.checkerPage.removeKeyword, { keyword })}
										onClick={() =>
											setKeywords(keywords.filter((item) => item !== keyword))
										}
									>
										<X size={14} aria-hidden="true" />
									</button>
								</span>
							))}
							<input
								id="checker-keyword"
								value={draft}
								maxLength={60}
								placeholder={t.checkerPage.keywordsPlaceholder}
								autoComplete="off"
								spellCheck={false}
								onChange={(event) => {
									const value = event.target.value;
									if (value.endsWith(",")) addKeyword(value);
									else setDraft(value);
								}}
								onKeyDown={(event) => {
									if (event.key === "Enter") {
										event.preventDefault();
										addKeyword(draft);
									} else if (event.key === "Backspace" && !draft) {
										setKeywords(keywords.slice(0, -1));
									}
								}}
								onBlur={() => draft && addKeyword(draft)}
							/>
						</div>
					</div>
					<label className="field">
						<span>{t.checkerPage.commentsLabel}</span>
						<textarea
							value={text}
							onChange={(event) => setText(event.target.value)}
							spellCheck={false}
						/>
					</label>
					<div className="checker-options">
						<label>
							<input
								type="checkbox"
								checked={ignoreAccents}
								onChange={(event) => setIgnoreAccents(event.target.checked)}
							/>
							{t.checkerPage.accent}
						</label>
						<label>
							<input
								type="checkbox"
								checked={allowTypos}
								onChange={(event) => setAllowTypos(event.target.checked)}
							/>
							{t.checkerPage.typo}
						</label>
					</div>
					<button className="button ghost-button" type="button" onClick={copyLink}>
						<Link2 size={16} aria-hidden="true" />
						<span aria-live="polite">
							{copied ? t.checkerPage.copied : t.checkerPage.copy}
						</span>
					</button>
				</div>
				<div className="checker-output card">
					{empty ? (
						<div className="checker-empty">
							<img src={emptyInboxUrl} alt="" width={240} height={240} loading="lazy" />
							<p>{t.checkerPage.empty}</p>
						</div>
					) : (
						<CheckerResults t={t} results={results} matched={matched} />
					)}
				</div>
			</div>
			<section className="checker-rules" aria-labelledby="rules-title">
				<h2 id="rules-title">{t.checkerPage.rulesTitle}</h2>
				<ul>
					{t.checkerPage.rules.map((rule) => (
						<li key={rule}>{rule}</li>
					))}
				</ul>
				<a className="button primary-button" href={signUpUrl}>
					{t.checkerPage.cta}
				</a>
			</section>
		</main>
	);
}
