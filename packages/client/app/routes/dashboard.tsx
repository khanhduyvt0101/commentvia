import { redirect } from "react-router";

/** Old link: the dashboard is Home now. */
export function clientLoader() {
	throw redirect("/");
}

export default function DashboardRedirect() {
	return null;
}
