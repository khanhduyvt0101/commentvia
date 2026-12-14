import { CircleCheck, Inbox, MailOpen, RotateCcw } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import {
	easeOutQuart,
	reducedMotion,
	runClock,
	setText,
	useInView,
} from "../hooks/motion";
import { fill, type Language, type WebsiteTranslation } from "../i18n";
import { formatNumber, signUpUrl } from "../site";
import "./hero-tally.css";

// Timeline of the hero (design spec §3.2), in ms.
const START = 480;
const END = 5600;
const STEP = 220;
const ARRIVE = 720; // comment enters -> keyword sweep (+180) -> relay dot (+200, 520 ms long)
const RUN = 6400;
const TOTAL = 1240;
const POOL = 12;
const COMMENTS = Math.floor((END - START) / STEP);

type Status = "sent" | "opened" | "requests";
const statusCycle: Status[] = [
	"sent",
	"opened",
	"sent",
	"requests",
	"sent",
	"opened",
	"sent",
];
const handles = [
	"mia_•••",
	"tom.c•••",
	"lea_k•••",
	"ana.m•••",
	"jules•••",
	"sam.r•••",
	"noor•••",
	"kai_•••",
	"vee.•••",
];
const StatusIcon = { sent: CircleCheck, opened: MailOpen, requests: Inbox };
const pick = <T,>(list: readonly T[], index: number) =>
	list[index % list.length] as T;
const row = (index: number) => ({
	id: index,
	handle: pick(handles, index),
	status: pick(statusCycle, index),
});
// The end frame: the six newest rows of a full run, newest first.
const endRows = Array.from({ length: 6 }, (_, i) => row(COMMENTS - 1 - i));

function Comment({ parts, handle }: { parts: string[]; handle: string }) {
	return (
		<>
			<span className="tc-handle">@{handle}</span>
			<span className="tc-text">
				{parts[0]}
				<mark>{parts[1]}</mark>
				{parts[2]}
			</span>
		</>
	);
}

export function HeroTally({
	t,
	language,
}: {
	t: WebsiteTranslation;
	language: Language;
}) {
	const stage = useRef<HTMLDivElement>(null);
	const comments = useRef<HTMLSpanElement>(null);
	const accounted = useRef<HTMLSpanElement>(null);
	const seen = useInView(stage, 0.3);
	const [run, setRun] = useState(0);
	const [arrived, setArrived] = useState<number | null>(null);
	const total = formatNumber(language, TOTAL);
	const samples = t.hero.sampleComments;
	// Phones hide the second sentence (the flat price) to bring the stage up; the price tag on the stage says it.
	const [, bodyHead = t.hero.body, bodyGap = "", bodyMore = ""] =
		/^(.+?[.!?。！？।])(\s*)(\S.*)$/su.exec(t.hero.body) ?? [];

	// Plays once on first view; "Watch it run" replays. Reduced motion keeps the prerendered end frame.
	useEffect(() => {
		if (seen && !reducedMotion()) setRun((value) => (value === 0 ? 1 : value));
	}, [seen]);

	useEffect(() => {
		const element = stage.current;
		if (!element || run === 0) return;
		element.dataset.state = "idle";
		void element.offsetWidth; // restart the CSS animations
		element.dataset.state = "run";
		let shown = 0;
		setArrived(0);
		const stop = runClock(element, (elapsed) => {
			const progress = easeOutQuart((elapsed - START) / (END - START));
			const trailing = easeOutQuart(
				(elapsed - START - 300) / (END - START - 300),
			);
			setText(
				comments.current,
				formatNumber(language, Math.round(TOTAL * progress)),
			);
			setText(
				accounted.current,
				formatNumber(language, Math.round(TOTAL * trailing)),
			);
			const count = Math.max(
				0,
				Math.min(COMMENTS, Math.floor((elapsed - START - ARRIVE) / STEP) + 1),
			);
			if (count !== shown) {
				shown = count;
				setArrived(count);
			}
			if (elapsed >= RUN) {
				element.dataset.state = "done";
				setArrived(null);
				return false;
			}
			return true;
		});
		return () => {
			stop();
			setText(comments.current, total);
			setText(accounted.current, total);
		};
	}, [run, language, total]);

	const rows =
		arrived === null
			? endRows
			: Array.from({ length: Math.min(6, arrived) }, (_, i) =>
					row(arrived - 1 - i),
				);

	return (
		<section className="hero" aria-labelledby="hero-title">
			<div className="hero-copy">
				<p className="kicker">{t.hero.kicker}</p>
				<h1 id="hero-title">{t.hero.title}</h1>
				<p className="hero-body">
					{bodyHead}
					{bodyMore ? (
						<span className="hero-body-more">
							{bodyGap}
							{bodyMore}
						</span>
					) : null}
				</p>
				<div className="hero-actions">
					<a className="button primary-button" href={signUpUrl}>
						{t.nav.getStarted}
					</a>
					<button
						className="button ghost-button replay-button"
						type="button"
						onClick={() => setRun((value) => value + 1)}
					>
						<RotateCcw size={16} aria-hidden="true" />
						{t.hero.replay}
					</button>
				</div>
				<ul className="proof-row">
					{t.hero.proofs.map((proof) => (
						<li key={proof}>
							<CircleCheck size={17} aria-hidden="true" />
							{proof}
						</li>
					))}
				</ul>
			</div>

			<div className="tally" ref={stage} data-state="idle">
				<figure
					className="tally-stage"
					role="img"
					aria-label={t.hero.stageLabel}
				>
					<div className="tally-canvas" aria-hidden="true">
						<svg
							className="bill-line"
							viewBox="0 0 400 60"
							preserveAspectRatio="none"
						>
							<polyline points="0,58 50,58 50,50 100,50 100,41 150,41 150,32 200,32 200,23 250,23 250,15 300,15 300,7 350,7 350,2 400,2" />
						</svg>
						<span className="bill-label">{t.hero.billLine}</span>

						<div className="phone">
							<div className="phone-screen">
								<div className="phone-post" />
								<div className="comment-column">
									{samples.slice(0, 4).map((parts, i) => (
										<p className="tc tc-static" key={`s${i}`}>
											<Comment parts={parts} handle={pick(handles, i + 3)} />
										</p>
									))}
									{Array.from({ length: POOL }, (_, i) => (
										<p
											className="tc tc-live"
											key={`l${i}`}
											style={{ "--i": i } as CSSProperties}
										>
											<Comment
												parts={pick(samples, i)}
												handle={pick(handles, i)}
											/>
										</p>
									))}
								</div>
							</div>
						</div>

						{Array.from({ length: POOL }, (_, i) => (
							<span
								className="relay"
								key={`d${i}`}
								style={{ "--i": i } as CSSProperties}
							>
								<span className="relay-dot" />
							</span>
						))}

						<div className="ledger">
							<div className="ledger-head">
								<div>
									<span className="ledger-label">{t.hero.comments}</span>
									<span className="ledger-number" ref={comments}>
										{total}
									</span>
								</div>
								<div>
									<span className="ledger-label">{t.hero.accounted}</span>
									<span className="ledger-number ok" ref={accounted}>
										{total}
									</span>
								</div>
							</div>
							<ul className="ledger-rows">
								{rows.map((item) => {
									const Icon = StatusIcon[item.status];
									return (
										<li
											className="ledger-row"
											data-status={item.status}
											key={item.id}
										>
											<div>
												<span className="lr-handle">@{item.handle}</span>
												<span className="kw-chip">{t.hero.keyword}</span>
												<span className="lr-status">
													<Icon size={15} />
													{t.hero.statuses[item.status]}
												</span>
											</div>
										</li>
									);
								})}
							</ul>
						</div>
						{/* Outside the ledger: its perforated-edge mask would clip the tag. */}
						<div className="price-tag">
							<strong>{t.hero.price}</strong>
							<span>{t.hero.perMonth}</span>
						</div>
					</div>
				</figure>
				<span className="example-label">{t.common.example}</span>
				<p className="tally-summary">
					{fill(t.hero.summary, { count: total })}
				</p>
			</div>
		</section>
	);
}
