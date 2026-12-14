/**
 * Support chat of the app (kit `@kit/support-chat`, mounted once at the top of <body> in `root.tsx`). The signed-in
 * user is passed as `userId`: the API's `/api/support/chat` route signs their id, email and name for the desk, a
 * sign-in merges the visitor's chat, a sign-out resets it. While the session is still loading the id is unknown.
 */
import { authClient } from "@commentvia/api-client/auth";
import { getDefaultApiBaseUrl } from "@commentvia/util";
import { SUPPORT_CHAT_PATH } from "@kit/support-chat";
import { SupportChat } from "@kit/support-chat/react";

const endpoint = `${getDefaultApiBaseUrl()}${SUPPORT_CHAT_PATH}`;

export function AppSupportChat() {
	const session = authClient.useSession();
	const userId = session.isPending
		? undefined
		: (session.data?.user.id ?? null);

	return <SupportChat endpoint={endpoint} userId={userId} />;
}
