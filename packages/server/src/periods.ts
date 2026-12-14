/** Day and period boundaries in the viewer's time zone, given as a UTC offset in minutes (`+420` for UTC+7). */
export const DAY_MS = 86_400_000;

/** Start of the viewer's day that contains `now`, as a UTC instant. */
export const startOfLocalDay = (now: Date, utcOffsetMinutes = 0) => {
	const offset = utcOffsetMinutes * 60_000;
	const local = now.getTime() + offset;
	return new Date(local - (((local % DAY_MS) + DAY_MS) % DAY_MS) - offset);
};

export type TallyRange = "today" | "7d" | "30d";

const rangeDays: Record<TallyRange, number> = { today: 1, "7d": 7, "30d": 30 };

/**
 * The range as whole local days ending with today, and the previous period of equal length right before it:
 * `today` = since local midnight (previous = yesterday), `7d` = today and the 6 days before (previous = the 7 before).
 */
export const tallyPeriods = (
	range: TallyRange,
	now: Date,
	utcOffsetMinutes = 0,
) => {
	const days = rangeDays[range];
	const todayStart = startOfLocalDay(now, utcOffsetMinutes).getTime();
	const from = new Date(todayStart - (days - 1) * DAY_MS);
	const to = new Date(todayStart + DAY_MS);
	const previousFrom = new Date(from.getTime() - days * DAY_MS);
	return { from, to, previousFrom, previousTo: from };
};
