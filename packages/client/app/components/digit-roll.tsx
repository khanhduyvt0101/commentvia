import { useMemo } from "react";
import { cn } from "@/lib/utils";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * A number whose digits roll to a new value (spec §5.2: digit-strip roll, 600 ms `--ease-out`). Each digit is a
 * vertical 0-9 strip moved with `translateY`; separators stay put. Under reduced motion the duration token is
 * 0.01ms, so the end state shows at once. Screen readers get the formatted value once (strips are aria-hidden).
 */
export function DigitRoll({
	value,
	locale,
	className,
}: {
	value: number;
	locale: string;
	className?: string;
}) {
	const formatted = useMemo(
		() => new Intl.NumberFormat(locale).format(value),
		[value, locale],
	);
	// Key by position from the right so the ones digit keeps its strip when the number grows.
	const chars = [...formatted];

	return (
		<span className={cn("cv-num inline-flex", className)} dir="ltr">
			<span className="sr-only">{formatted}</span>
			<span aria-hidden className="inline-flex">
				{chars.map((char, index) => {
					const fromRight = chars.length - index;
					const digit = DIGITS.indexOf(char);
					if (digit < 0) {
						return (
							<span className="inline-block" key={`s${fromRight}`}>
								{char}
							</span>
						);
					}
					return (
						<span className="cv-digit" key={`d${fromRight}`}>
							<span style={{ transform: `translateY(-${digit * 10}%)` }}>
								{DIGITS.map((d) => (
									<span className="block h-[1em] leading-none" key={d}>
										{d}
									</span>
								))}
							</span>
						</span>
					);
				})}
			</span>
		</span>
	);
}
