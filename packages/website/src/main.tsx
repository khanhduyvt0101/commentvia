import { getDefaultApiBaseUrl } from "@commentvia/util";
import { SUPPORT_CHAT_PATH } from "@kit/support-chat";
import { SupportChat } from "@kit/support-chat/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import "./styles.css";
import { initTelemetry } from "./telemetry";

initTelemetry();

createRoot(document.getElementById("root") as HTMLElement).render(
	<StrictMode>
		{/* Support chat, anonymous on the marketing site. The launcher is painted by /support-chat-early.js
		    (vite.config.ts); the chat loads after the page's load event and an idle moment. */}
		<SupportChat
			early="external"
			endpoint={`${getDefaultApiBaseUrl()}${SUPPORT_CHAT_PATH}`}
			userId={null}
		/>
		<App />
	</StrictMode>,
);
