import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/tokens";
import { cn } from "@/lib/utils";

/**
 * A price whose characters roll in when it changes (upgrade sheet plan toggle, spec §5.7): WAAPI, 400 ms
 * `--ease-out`, 25 ms stagger. First render and reduced motion show the value at once.
 */
export function PriceRoll({
	text,
	className,
}: {
	text: string;
	className?: string;
}) {
	const ref = useRef<HTMLSpanElement>(null);
	const first = useRef(true);

	useEffect(() => {
		if (first.current) {
			first.current = false;
			return;
		}
		if (!text || prefersReducedMotion()) return;
		const chars = ref.current?.querySelectorAll<HTMLElement>("[data-char]");
		chars?.forEach((char, index) => {
			char.animate(
				[
					{ transform: "translateY(0.6em)", opacity: 0 },
					{ transform: "translateY(0)", opacity: 1 },
				],
				{
					duration: 400,
					delay: index * 25,
					easing: "cubic-bezier(.2,.8,.2,1)",
					fill: "backwards",
				},
			);
		});
	}, [text]);

	return (
		<span
			className={cn("cv-num inline-flex overflow-hidden", className)}
			dir="ltr"
			ref={ref}
		>
			<span className="sr-only">{text}</span>
			<span aria-hidden className="inline-flex">
				{[...text].map((char, index) => (
					<span
						className="inline-block whitespace-pre"
						data-char
						key={`${text}-${index}`}
					>
						{char}
					</span>
				))}
			</span>
		</span>
	);
}
