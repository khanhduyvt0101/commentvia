import { env } from "cloudflare:workers";
import { afterEach, beforeEach, vi } from "vitest";
import { resetCashbook } from "~/lib/cashbook.ts";
import { resetAuth } from "~/lib/create-auth.ts";
import { outbox } from "~/lib/send-email.ts";
import { createTestDb, dbState } from "./test-db.ts";

vi.mock("~/lib/get-db.ts", () => ({
  getDb: () => {
    if (!dbState.current) throw new Error("test database is not ready");
    return dbState.current;
  },
}));

/** Preview-like vars every test starts from. Values are fixtures, not credentials. */
export const testEnv = {
  APP_ENV: "test",
  APP_RELEASE: "test",
  WEBSITE_URL: "https://staging.commentvia.com",
  API_URL: "https://staging-api.commentvia.com",
  APP_URL: "https://staging-app.commentvia.com",
  COOKIE_DOMAIN: "",
  AUTH_COOKIE_PREFIX: "commentvia-test",
  EMAIL_FROM: "CommentVia <team@commentvia.com>",
  POLAR_SERVER: "sandbox",
  POLAR_PRODUCT_PRO: "prod_pro_fixture",
  POLAR_ORGANIZATION_ID: "org_fixture",
  WATCH_HOST: "",
  WATCH_KEY: "",
  BETTER_AUTH_SECRET: "fixture-auth-value-for-unit-tests",
};

beforeEach(() => {
  for (const key of Object.keys(env)) Reflect.deleteProperty(env, key);
  Object.assign(env, testEnv);
  dbState.current = createTestDb();
  outbox.length = 0;
  resetAuth();
  resetCashbook();
  vi.spyOn(console, "log").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});
