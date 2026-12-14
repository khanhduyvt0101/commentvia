import { getDefaultApiBaseUrl } from "@commentvia/util";
import { SUPPORT_CHAT_PATH } from "@kit/support-chat";
import { SupportChat } from "@kit/support-chat/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { App } from "./app";
import "./styles.css";
import { getPathLanguage, getPathLegalPage } from "./site";
import { initTelemetry } from "./telemetry";

initTelemetry();

// The page is prerendered (scripts/generate-seo.ts): hydrate the same tree the server rendered for this path.
const pathname = window.location.pathname;
hydrateRoot(
	document.getElementById("root") as HTMLElement,
	<StrictMode>
		{/* Support chat, anonymous on the marketing site. The launcher is painted by /support-chat-early.js
		    (vite.config.ts); the chat loads after the page's load event and an idle moment. It renders nothing
		    into #root, so the prerendered HTML (App only) still matches. */}
		<SupportChat
			early="external"
			endpoint={`${getDefaultApiBaseUrl()}${SUPPORT_CHAT_PATH}`}
			userId={null}
		/>
		<App
			initialLanguage={getPathLanguage(pathname) ?? "en"}
			page={getPathLegalPage(pathname)}
		/>
	</StrictMode>,
);
