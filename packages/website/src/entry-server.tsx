import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { App } from "./app";
import { preparePage as prepare } from "./entry-client";
import type { Language } from "./i18n";
import type { SitePage } from "./site";

export type PreparePage = (language: Language, page: SitePage) => Promise<void>;
export type RenderPage = (language: Language, page: SitePage) => string;

/** Loads what a page renders (its language's copy, legal text); the browser does the same before hydrating. */
export const preparePage: PreparePage = prepare;

/** The prerendered body of one page (after `preparePage`); src/main.tsx hydrates the same tree. */
export const renderPage: RenderPage = (language, page) =>
	renderToString(
		<StrictMode>
			<App initialLanguage={language} page={page} />
		</StrictMode>,
	);
