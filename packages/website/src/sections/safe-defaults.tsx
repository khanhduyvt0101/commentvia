import { Gauge, MessageCircleReply, Send } from "lucide-react";
import { type CSSProperties, useRef } from "react";
import { useInView } from "../hooks/motion";
import type { WebsiteTranslation } from "../i18n";
import "./safe-defaults.css";

export function SafeDefaults({ t }: { t: WebsiteTranslation }) {
	const grid = useRef<HTMLDivElement>(null);
	useInView(grid, 0.3);
	const { pacing, replies, requests } = t.safety;
	return (
		<section className="section safety" aria-labelledby="safety-title">
			<div className="section-head">
				<p className="kicker">{t.safety.kicker}</p>
				<h2 className="section-title" id="safety-title">
					{t.safety.title}
				</h2>
				<p className="section-body">{t.safety.body}</p>
			</div>
			<div className="safety-grid" ref={grid}>
				<article className="safety-card card">
					<div className="safety-visual pace" aria-hidden="true">
						<div className="pace-meter">
							<span className="pace-fill" />
							<span className="pace-limit" />
						</div>
						<span className="pace-label">{pacing.meter}</span>
					</div>
					<h3>
						<Gauge size={20} aria-hidden="true" />
						{pacing.title}
					</h3>
					<p>{pacing.body}</p>
				</article>
				<article className="safety-card card">
					<div className="safety-visual replies" aria-hidden="true">
						{replies.bubbles.map((bubble, index) => (
							<span
								className="reply-bubble"
								key={bubble}
								style={{ "--i": index } as CSSProperties}
							>
								{bubble}
							</span>
						))}
					</div>
					<h3>
						<MessageCircleReply size={20} aria-hidden="true" />
						{replies.title}
					</h3>
					<p>{replies.body}</p>
				</article>
				<article className="safety-card card">
					<div className="safety-visual requests" aria-hidden="true">
						<div className="mini-dm">
							<span className="mini-dm-bubble">{requests.dm}</span>
							<span className="mini-dm-button">{requests.button}</span>
						</div>
					</div>
					<h3>
						<Send size={20} aria-hidden="true" />
						{requests.title}
					</h3>
					<p>{requests.body}</p>
				</article>
			</div>
		</section>
	);
}
