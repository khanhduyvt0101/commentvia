import { account, plan, pricing } from "./account";
import { billing } from "./billing";
import { connections } from "./connections";
import { dashboard } from "./dashboard";
import { media, scan } from "./media";
import { metaConnection, platformReadiness } from "./platform";
import { rule } from "./rule";
import { rules } from "./rules";
import { health } from "./system";
import { tally, trail } from "./trail";

export const router = {
	account,
	billing,
	connections,
	dashboard,
	health,
	media,
	metaConnection,
	plan,
	platformReadiness,
	pricing,
	rule,
	rules,
	scan,
	tally,
	trail,
} as const;

export type AppRouter = typeof router;
