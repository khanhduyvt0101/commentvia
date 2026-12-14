import {
	index,
	layout,
	type RouteConfig,
	route,
} from "@react-router/dev/routes";

export default [
	layout("routes/app-layout.tsx", [
		index("routes/home.tsx"),
		route("rules", "routes/rules.tsx"),
		// The editor (T7-G2) serves both paths from one module.
		route("rules/new", "routes/rule-editor.tsx", { id: "rule-new" }),
		route("rules/:id", "routes/rule-editor.tsx", { id: "rule-edit" }),
		route("trail", "routes/trail.tsx"),
		route("account", "routes/account.tsx"),
		// Opens the plan / upgrade view (spec §5.7; the real sheet lands with T7-G3).
		route("plan", "routes/plan.tsx"),
		// Kept: Instagram OAuth returns to /connections?provider=meta.
		route("connections", "routes/connections.tsx"),
	]),
	route("onboarding", "routes/onboarding.tsx"),
	// Old links: /analytics -> the Trail's funnel view, /dashboard -> Home.
	route("analytics", "routes/analytics.tsx"),
	route("dashboard", "routes/dashboard.tsx"),
	route("auth/:view?", "routes/auth.tsx"),
] satisfies RouteConfig;
