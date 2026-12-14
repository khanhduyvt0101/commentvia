import { connections } from "./connections";
import { dashboard } from "./dashboard";
import { metaConnection, platformReadiness } from "./platform";
import { rules } from "./rules";
import { health } from "./system";

export const router = {
	connections,
	dashboard,
	health,
	metaConnection,
	platformReadiness,
	rules,
} as const;

export type AppRouter = typeof router;
