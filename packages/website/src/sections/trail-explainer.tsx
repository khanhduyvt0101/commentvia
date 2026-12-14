import {
	ChevronDown,
	CircleCheck,
	CircleSlash,
	CircleX,
	Hourglass,
	MailOpen,
} from "lucide-react";
import { type CSSProperties, useRef, useState } from "react";
import { useInView } from "../hooks/motion";
import type { WebsiteTranslation } from "../i18n";
import "./trail-explainer.css";

type Row = WebsiteTranslation["trail"]["rows"][number];
type TimelineKey = keyof WebsiteTranslation["trail"]["timeline"];

const StatusIcon: Record<string, typeof CircleCheck> = {
	sent: CircleCheck,
	opened: MailOpen,
	held: Hourglass,
	skipped: CircleSlash,
	failed: CircleX,
};
const handles = ["mia_•••", "tom.c•••", "lea_k•••", "sam.r•••", "noor•••"];
// Example times for each row's mini timeline (spec §5.3).
const timelines: Record<string, [TimelineKey, string][]> = {
	sent: [
		["received", "12:04:10"],
		["matched", "12:04:10"],
		["queued", "12:04:11"],
		["sent", "12:04:12"],
	],
	opened: [
		["received", "12:03:52"],
		["matched", "12:03:52"],
		["sent", "12:03:54"],
		["opened", "12:05:20"],
	],
	held: [
		["received", "11:58:03"],
		["matched", "11:58:03"],
		["held", "11:58:03"],
	],
	skipped: [
		["received", "Dec 3"],
		["expired", "Dec 10"],
	],
	failed: [
		["received", "09:12:44"],
		["matched", "09:12:44"],
		["failed", "09:12:46"],
	],
};

function TrailRow({
	row,
	index,
	labels,
}: {
	row: Row;
	index: number;
	labels: WebsiteTranslation["trail"]["timeline"];
}) {
	const [open, setOpen] = useState(false);
	const Icon = StatusIcon[row.status] ?? CircleCheck;
	const [before, keyword, after] = row.comment;
	return (
		<li
			className="trail-row card"
			data-status={row.status}
			style={{ "--i": index } as CSSProperties}
		>
			<button
				type="button"
				className="trail-row-main"
				aria-expanded={open}
				onClick={() => setOpen((value) => !value)}
			>
				<span className="trail-handle">@{handles[index]}</span>
				<span className="trail-comment">
					{before}
					<mark>{keyword}</mark>
					{after}
				</span>
				<svg className="trail-connector" viewBox="0 0 40 16" aria-hidden="true">
					<path d="M1 8 C 14 1, 26 15, 39 8" pathLength={1} />
				</svg>
				<span className="trail-status">
					{row.status === "held" ? (
						<span className="countdown" aria-hidden="true" />
					) : (
						<Icon size={16} aria-hidden="true" />
					)}
					{row.label}
				</span>
				<span className="trail-reason">{row.reason}</span>
				<ChevronDown className="trail-chevron" size={18} aria-hidden="true" />
			</button>
			<div className="trail-detail" hidden={!open}>
				<ol>
					{(timelines[row.status] ?? []).map(([step, time]) => (
						<li key={step}>
							<span className="dot" aria-hidden="true" />
							<span>{labels[step]}</span>
							<time className="num">{time}</time>
						</li>
					))}
				</ol>
			</div>
		</li>
	);
}

export function TrailExplainer({ t }: { t: WebsiteTranslation }) {
	const list = useRef<HTMLOListElement>(null);
	const seen = useInView(list, 0.4);
	return (
		<section className="section trail" id="how" aria-labelledby="trail-title">
			<div className="trail-copy">
				<p className="kicker">{t.trail.kicker}</p>
				<h2 className="section-title" id="trail-title">
					{t.trail.title}
				</h2>
				<p className="section-body">{t.trail.body}</p>
				<ol className="trail-steps">
					{t.trail.steps.map((step, index) => (
						<li key={step}>
							<span className="num" aria-hidden="true">
								{index + 1}
							</span>
							{step}
						</li>
					))}
				</ol>
			</div>
			<div className="trail-demo">
				<div className="trail-demo-head">
					<span className="example-label">{t.common.example}</span>
					<span className="trail-hint">{t.trail.hint}</span>
				</div>
				<ol className="trail-rows" ref={list} data-seen={seen || undefined}>
					{t.trail.rows.map((row, index) => (
						<TrailRow
							row={row}
							index={index}
							labels={t.trail.timeline}
							key={row.status}
						/>
					))}
				</ol>
			</div>
		</section>
	);
}
