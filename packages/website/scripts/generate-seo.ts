import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { PreparePage, RenderPage } from "../src/entry-server";
import {
	type PageSlug,
	pages,
	renderHtml,
	siteUrl,
	sitemapXml,
	supportedLanguages,
} from "./lib/seo-pages";

// Every page is prerendered (react-dom/server) so the headline is in the HTML; src/main.tsx hydrates it.
// The server entry is built by `vite build --ssr` (package.json `build`) so asset URLs match the client bundle.
const distDir = fileURLToPath(new URL("../dist", import.meta.url));
const ssrEntry = fileURLToPath(
	new URL("../build/ssr/entry-server.js", import.meta.url),
);
const indexPath = join(distDir, "index.html");
const { preparePage, renderPage } = (await import(
	pathToFileURL(ssrEntry).href
)) as { preparePage: PreparePage; renderPage: RenderPage };

const appPage = (page: PageSlug) => (page === "" ? undefined : page);
// Inter (src/styles/fonts.css) is preloaded: the headline is the LCP element.
const font = (await readdir(join(distDir, "assets"))).find((name) =>
	/^inter-latin-wght-normal-.*\.woff2$/.test(name),
);
const fontHref = font ? `/assets/${font}` : undefined;

async function writePage(pathname: string, html: string) {
	const filePath = join(distDir, pathname, "index.html");
	await mkdir(dirname(filePath), { recursive: true });
	await writeFile(filePath, html);
}

const template = await readFile(indexPath, "utf8");
for (const language of supportedLanguages) {
	for (const page of pages) await preparePage(language, appPage(page));
}
await writeFile(
	indexPath,
	renderHtml(template, "en", "", renderPage("en", undefined), fontHref),
);

for (const page of pages) {
	for (const language of supportedLanguages) {
		await writePage(
			`${language}/${page}`,
			renderHtml(
				template,
				language,
				page,
				renderPage(language, appPage(page)),
				fontHref,
			),
		);
	}
}

await writeFile(
	join(distDir, "robots.txt"),
	`User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`,
);
await writeFile(join(distDir, "sitemap.xml"), sitemapXml());

console.log(
	`Prerendered SEO HTML, robots.txt, and sitemap.xml for ${supportedLanguages.length} languages.`,
);
