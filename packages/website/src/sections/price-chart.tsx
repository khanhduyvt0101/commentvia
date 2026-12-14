import { useRef } from "react";
import { useInView } from "../hooks/motion";
import type { WebsiteTranslation } from "../i18n";

// Illustration only: a flat line (CommentVia) against a stepped per-contact price. No numbers on the axes.
const steps =
	"M 0 170 H 80 V 150 H 160 V 128 H 240 V 104 H 320 V 78 H 400 V 50 H 480 V 22 H 560";

export function PriceChart({ t }: { t: WebsiteTranslation }) {
	const figure = useRef<HTMLElement>(null);
	const seen = useInView(figure, 0.5);
	return (
		<figure
			className="price-chart card"
			ref={figure}
			data-seen={seen || undefined}
		>
			<figcaption>{t.pricing.chart.title}</figcaption>
			<svg
				viewBox="0 0 560 190"
				role="img"
				aria-label={`${t.pricing.chart.flat}. ${t.pricing.chart.steps}.`}
			>
				<path className="chart-steps" d={steps} />
				<path className="chart-flat" d="M 0 120 H 560" pathLength={1} />
			</svg>
			<ul className="chart-legend">
				<li className="flat">{t.pricing.chart.flat}</li>
				<li className="steps">{t.pricing.chart.steps}</li>
			</ul>
			<p className="chart-axis">{t.pricing.chart.axis} →</p>
		</figure>
	);
}
