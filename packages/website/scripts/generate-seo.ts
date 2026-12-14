import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { RenderPage } from "../src/entry-server";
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
const { renderPage } = (await import(pathToFileURL(ssrEntry).href)) as {
	renderPage: RenderPage;
};

const appPage = (page: PageSlug) => (page === "" ? undefined : page);

async function writePage(pathname: string, html: string) {
	const filePath = join(distDir, pathname, "index.html");
	await mkdir(dirname(filePath), { recursive: true });
	await writeFile(filePath, html);
}

const template = await readFile(indexPath, "utf8");
await writeFile(
	indexPath,
	renderHtml(template, "en", "", renderPage("en", undefined)),
);

for (const page of pages) {
	for (const language of supportedLanguages) {
		await writePage(
			`${language}/${page}`,
			renderHtml(template, language, page, renderPage(language, appPage(page))),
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
