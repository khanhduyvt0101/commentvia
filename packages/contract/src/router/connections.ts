import { oc } from "@orpc/contract";
import { z } from "zod";

export const igAccountStatusSchema = z.enum([
	"connected",
	"needs_reconnect",
	"disconnected",
]);

/** A connected Instagram professional account as the app sees it (never a token). */
export const igAccountSchema = z.object({
	id: z.string(),
	igUserId: z.string(),
	username: z.string(),
	status: igAccountStatusSchema,
	tokenExpiresAt: z.string().nullable(),
	lastWebhookAt: z.string().nullable(),
	connectedAt: z.string(),
});

export const connectionsPayloadSchema = z.object({
	/** false = the Instagram connection is off on this server (no app keys yet). */
	configured: z.boolean(),
	accounts: z.array(igAccountSchema),
});

export const connections = {
	list: oc
		.route({
			method: "GET",
			path: "/connections",
			summary: "List the signed-in user's connected Instagram accounts",
			tags: ["Platform"],
		})
		.output(connectionsPayloadSchema),
};

export type IgAccount = z.infer<typeof igAccountSchema>;
export type ConnectionsPayload = z.infer<typeof connectionsPayloadSchema>;
