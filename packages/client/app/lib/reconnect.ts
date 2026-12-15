import { orpc } from "@commentvia/api-client/orpc";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useAccount } from "./queries";

/**
 * Starts the existing Instagram connection flow (`metaConnection` -> Instagram consent -> `/connections?provider=meta`).
 * The API upserts the account by Instagram user id, so the same flow turns a `needs_reconnect` account back to
 * `connected`. Without an authorization URL (connections off on this server) it opens `/connections`, which explains.
 */
export const useReconnectInstagram = () => {
	const navigate = useNavigate();
	const [busy, setBusy] = useState(false);
	const reconnect = async () => {
		setBusy(true);
		try {
			const payload = await orpc.metaConnection();
			if (payload.authorizationUrl) {
				window.location.href = payload.authorizationUrl;
				return;
			}
			void navigate("/connections");
		} catch {
			void navigate("/connections");
		}
		setBusy(false);
	};
	return { reconnect, busy };
};

/**
 * The Instagram account whose access Instagram no longer accepts (`needs_reconnect`, or `disconnected`), or null.
 * While one exists, DMs are paused: the app greys live signals instead of promising sends.
 */
export const useBrokenConnection = () => {
	const account = useAccount();
	return (
		account.data?.accounts.find((item) => item.status !== "connected") ?? null
	);
};
