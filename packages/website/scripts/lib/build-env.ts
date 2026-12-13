/** Production origins baked into both builds (also for previews, so a preview serves the same bytes as production). */
export const prodBuildEnv = {
	REQUIRE_PROD_URLS: "true",
	VITE_API_URL: "https://api.commentvia.com",
	VITE_APP_URL: "https://app.commentvia.com",
	VITE_WEBSITE_URL: "https://commentvia.com",
	VITE_COMMENTVIA_LOCAL: "false",
};
