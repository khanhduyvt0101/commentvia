import { getDefaultApiBaseUrl } from "@commentvia/util/urls";
import { SUPPORT_CHAT_PATH } from "@kit/support-chat";
import { SupportChat } from "@kit/support-chat/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { App } from "./app";
import { preparePage } from "./entry-client";
import "./styles/index.css";
import { getPathLanguage, getPathPage } from "./site";
import { handleChunkError, initTelemetry } from "./telemetry";

initTelemetry();

// The page is prerendered (scripts/generate-seo.ts): load the same copy, then hydrate the tree the server rendered.
const pathname = window.location.pathname;
const language = getPathLanguage(pathname) ?? "en";
const page = getPathPage(pathname);

const start = () => {
	hydrateRoot(
		document.getElementById("root") as HTMLElement,
		<StrictMode>
			{/* Support chat, anonymous on the marketing site. The launcher is painted by /support-chat-early.js
			    (vite.config.ts); the chat loads after the page's load event and an idle moment. It renders
			    nothing into #root, so the prerendered HTML (App only) still matches. */}
			<SupportChat
				early="external"
				endpoint={`${getDefaultApiBaseUrl()}${SUPPORT_CHAT_PATH}`}
				userId={null}
			/>
			<App initialLanguage={language} page={page} />
		</StrictMode>,
	);
};

// Without its copy the page is not hydrated: the prerendered HTML stays, readable and with working links.
preparePage(language, page).then(start, (error) =>
	handleChunkError(error, "page-start"),
);
