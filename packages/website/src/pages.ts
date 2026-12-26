import type { ComponentType } from "react";
import type { WebsiteTranslation } from "./i18n";
import { loadChunk } from "./lib/chunks";

type PageComponent = ComponentType<{ t: WebsiteTranslation }>;

// The Keyword Checker page is its own chunk (it carries the share-link decoder); loaded before render/hydration.
let checker: PageComponent | undefined;

export async function loadCheckerPage(): Promise<void> {
	checker ??= (await loadChunk(() => import("./pages/keyword-checker-page")))
		.KeywordCheckerPage;
}

export const checkerPage = (): PageComponent | undefined => checker;
