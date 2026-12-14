import { Clock } from "lucide-react";
import { type CSSProperties, useCallback, useRef } from "react";
import { useCountUp, useInView } from "../hooks/motion";
import type { Language, WebsiteTranslation } from "../i18n";
import { formatNumber } from "../site";
import "./rewind.css";

// Example numbers (labelled "Example" on the page): people who asked per day, oldest first.
const perDay = [61, 38, 29, 24, 22, 21, 19];
const total = perDay.reduce((sum, count) => sum + count, 0);
const peak = Math.max(...perDay);

export function Rewind({
	t,
	language,
}: {
	t: WebsiteTranslation;
	language: Language;
}) {
	const visual = useRef<HTMLDivElement>(null);
	const count = useRef<HTMLSpanElement>(null);
	const seen = useInView(visual, 0.4);
	const format = useCallback(
		(value: number) => formatNumber(language, value),
		[language],
	);
	useCountUp(count, total, seen, format, 1100);
	return (
		<section className="section rewind" aria-labelledby="rewind-title">
			<div className="rewind-visual card" ref={visual} data-seen={seen || undefined}>
				<span className="example-label">{t.common.example}</span>
				<div className="rewind-post" aria-hidden="true" />
				<p className="rewind-count">
					<span className="num" ref={count}>
						{formatNumber(language, total)}
					</span>
					<span>{t.rewind.count}</span>
				</p>
				<ol className="rewind-days" aria-label={t.rewind.days}>
					{perDay.map((value, index) => (
						<li
							// biome-ignore lint/suspicious/noArrayIndexKey: fixed seven days
							key={index}
							className={index === 0 ? "oldest" : undefined}
							style={
								{ "--h": value / peak, "--i": index } as CSSProperties
							}
						>
							<span className="bar" />
							{index === 0 ? (
								<Clock size={14} aria-hidden="true" />
							) : null}
						</li>
					))}
				</ol>
				<p className="rewind-expiring">
					<Clock size={14} aria-hidden="true" />
					{t.rewind.expiring}
				</p>
			</div>
			<div className="rewind-copy">
				<p className="kicker">{t.rewind.kicker}</p>
				<h2 className="section-title" id="rewind-title">
					{t.rewind.title}
				</h2>
				<p className="section-body">{t.rewind.body}</p>
				<p className="rewind-rule">{t.rewind.rule}</p>
			</div>
		</section>
	);
}
