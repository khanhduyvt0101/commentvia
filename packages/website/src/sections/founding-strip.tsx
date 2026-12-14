import { useEffect, useState } from "react";
import { fill, type Language, type WebsiteTranslation } from "../i18n";
import { apiBaseUrl, formatNumber } from "../site";

// Seats left come from the API at runtime, never baked in; on any error, 404 or zero seats the strip stays hidden.
// Public oRPC procedure `pricing.foundingSeats`, called with a plain fetch in the oRPC JSON envelope so the landing
// bundle does not pull in the oRPC client.
const foundingSeatsUrl = `${apiBaseUrl}/rpc/pricing/foundingSeats`;

async function fetchSeatsLeft(signal: AbortSignal): Promise<number | null> {
	try {
		const response = await fetch(foundingSeatsUrl, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ json: {} }),
			signal,
		});
		if (!response.ok) return null;
		const body = (await response.json()) as {
			json?: { seatsLeft?: unknown };
		};
		const left = body.json?.seatsLeft;
		return typeof left === "number" && Number.isInteger(left) && left > 0
			? left
			: null;
	} catch {
		return null;
	}
}

export function FoundingStrip({
	t,
	active,
	price,
	limit,
	language,
}: {
	t: WebsiteTranslation;
	/** Fetch only once the pricing section is near the screen. */
	active: boolean;
	price: string;
	limit: string;
	language: Language;
}) {
	const [left, setLeft] = useState<number | null>(null);
	useEffect(() => {
		if (!active) return;
		const controller = new AbortController();
		void fetchSeatsLeft(controller.signal).then(setLeft);
		return () => controller.abort();
	}, [active]);
	return (
		<p className="founding-strip" hidden={left === null}>
			{left === null
				? null
				: fill(t.pricing.founding, {
						price,
						limit,
						left: formatNumber(language, left),
					})}
		</p>
	);
}
