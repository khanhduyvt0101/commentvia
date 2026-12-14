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

export const contract = {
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

export * from "./account";
export * from "./billing";
export * from "./connections";
export * from "./dashboard";
export * from "./errors";
export * from "./media";
export * from "./platform";
export * from "./rule";
export * from "./rules";
export * from "./system";
export * from "./trail";
