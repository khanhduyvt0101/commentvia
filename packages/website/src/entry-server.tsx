import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { App } from "./app";
import type { Language } from "./i18n";
import type { SitePage } from "./site";

export type RenderPage = (language: Language, page: SitePage) => string;

/** The prerendered body of one page; src/main.tsx hydrates the same tree. */
export const renderPage: RenderPage = (language, page) =>
	renderToString(
		<StrictMode>
			<App initialLanguage={language} page={page} />
		</StrictMode>,
	);
