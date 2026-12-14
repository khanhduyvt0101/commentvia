import { auth } from "./auth";

export type SessionRef = { userId: string; sessionId: string };

/** The better-auth session behind the request's cookie, or undefined when signed out. */
export const getSession = async (
	headers: Headers,
): Promise<SessionRef | undefined> => {
	const result = await auth.api.getSession({ headers });
	if (!result?.user?.id) {
		return undefined;
	}
	return { userId: result.user.id, sessionId: result.session.id };
};
