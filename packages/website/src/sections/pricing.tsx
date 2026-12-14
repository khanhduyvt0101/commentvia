import {
	FOUNDING_SEATS,
	formatPrice,
	limits,
	monthlyCents,
	type Plan,
	plans,
} from "@commentvia/util/plans";
import { Check } from "lucide-react";
import { useRef, useState } from "react";
import { useInView } from "../hooks/motion";
import { fill, type Language, type WebsiteTranslation } from "../i18n";
import { formatNumber, signUpUrl } from "../site";
import { FoundingStrip } from "./founding-strip";
import { PriceChart } from "./price-chart";
import "./pricing.css";

type Period = "month" | "year";
const plan = (predicate: (item: Plan) => boolean) =>
	plans.find(predicate) as Plan;
const free = plan((item) => item.tier === "free");
const pro = {
	month: plan((item) => item.tier === "pro" && !item.founding && item.interval === "month"),
	year: plan((item) => item.tier === "pro" && !item.founding && item.interval === "year"),
};
const founding = plans.find((item) => item.founding);

/** "$120" as rolling digits (spec §3.7: digits roll when the period changes); screen readers get the text. */
function PriceRoll({ value }: { value: string }) {
	const chars = [...value];
	return (
		<span className="price-roll">
			<span className="sr-only">{value}</span>
			<span className="price-digits" aria-hidden="true">
				{chars.map((char, index) => {
					const key = chars.length - index;
					return /\d/.test(char) ? (
						<span className="digit" key={key}>
							<span
								className="strip"
								style={{ translate: `0 ${-Number(char)}em` }}
							>
								0123456789
							</span>
						</span>
					) : (
						<span key={key}>{char}</span>
					);
				})}
			</span>
		</span>
	);
}

export function Pricing({
	t,
	language,
}: {
	t: WebsiteTranslation;
	language: Language;
}) {
	const [period, setPeriod] = useState<Period>("month");
	const section = useRef<HTMLElement>(null);
	const seen = useInView(section, 0.15);
	const proPlan = pro[period];
	const values = {
		rules: formatNumber(language, limits.free.liveRules ?? 0),
		dms: formatNumber(language, limits.free.dmsPerMonth ?? 0),
	};
	return (
		<section className="section pricing" id="pricing" ref={section} aria-labelledby="pricing-title">
			<div className="section-head centered">
				<h2 className="section-title" id="pricing-title">
					{t.pricing.title}
				</h2>
				<p className="section-body">{t.pricing.body}</p>
			</div>
			<div className="period-toggle" role="radiogroup" aria-label={t.pricing.billing}>
				{(["month", "year"] as const).map((option) => (
					<button
						key={option}
						type="button"
						role="radio"
						aria-checked={period === option}
						onClick={() => setPeriod(option)}
					>
						{option === "month" ? t.pricing.monthly : t.pricing.yearly}
						{option === "year" ? (
							<span className="save">{t.pricing.yearlySave}</span>
						) : null}
					</button>
				))}
			</div>
			<div className="plan-grid">
				<article className="plan-card card">
					<h3>{t.pricing.free.name}</h3>
					<p className="plan-tagline">{t.pricing.free.tagline}</p>
					<p className="plan-price">
						<strong>{formatPrice(free.priceCents)}</strong>
						<span>{t.pricing.free.period}</span>
					</p>
					<a className="button ghost-button" href={signUpUrl}>
						{t.pricing.free.cta}
					</a>
					<ul className="plan-features">
						{t.pricing.free.features.map((feature) => (
							<li key={feature}>
								<Check size={17} aria-hidden="true" />
								{fill(feature, { ...values, days: limits.free.trailDays })}
							</li>
						))}
					</ul>
				</article>
				<article className="plan-card card pro">
					<span className="ribbon">{t.pricing.pro.ribbon}</span>
					<h3>{t.pricing.pro.name}</h3>
					<p className="plan-tagline">{t.pricing.pro.tagline}</p>
					<p className="plan-price">
						<strong>
							<PriceRoll value={formatPrice(proPlan.priceCents)} />
						</strong>
						<span>
							{period === "month" ? t.pricing.pro.perMonth : t.pricing.pro.perYear}
						</span>
					</p>
					<p className="plan-note">
						{period === "year"
							? fill(t.pricing.pro.yearlyNote, {
									price: formatPrice(monthlyCents(proPlan)),
								})
							: "\u00a0"}
					</p>
					<a className="button primary-button" href={signUpUrl}>
						{t.pricing.pro.cta}
					</a>
					<p className="plan-small">{t.pricing.pro.note}</p>
					<ul className="plan-features">
						{t.pricing.pro.features.map((feature) => (
							<li key={feature}>
								<Check size={17} aria-hidden="true" />
								{fill(feature, { days: limits.pro.trailDays })}
							</li>
						))}
					</ul>
				</article>
			</div>
			{founding ? (
				<FoundingStrip
					t={t}
					active={seen}
					price={formatPrice(founding.priceCents)}
					limit={formatNumber(language, FOUNDING_SEATS)}
					language={language}
				/>
			) : null}
			<PriceChart t={t} />
		</section>
	);
}
