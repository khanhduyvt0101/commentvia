import { supportChatEarly } from "@kit/support-chat/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	clearScreen: false,
	envDir: "../..",
	// supportChatEarly: the support chat launcher at first paint (the page is client-rendered, so no inline script).
	plugins: [react(), supportChatEarly()],
	server: {
		port: 41410,
		strictPort: true,
	},
});
