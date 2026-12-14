import { redirect } from "react-router";

/** Old link: analytics moved into the Delivery Trail's funnel view (spec §4). */
export function clientLoader() {
	throw redirect("/trail?view=funnel");
}

export default function AnalyticsRedirect() {
	return null;
}
