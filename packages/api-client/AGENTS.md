# api-client (`@commentvia/api-client`)

Typed client of the API for the app and the website: `orpc.ts` (oRPC link to `<api>/rpc`, cookies included, `Accept-Language` = the page's `<html lang>` so saved rules
get the app's language for their fixed DM texts),
`auth.ts` (better-auth client, base path `/api/auth`), `urls.ts` (app sign-in/up URLs), `errors.ts` (`appErrorOf`: the typed app error
(`rule_limit`, `pro_required`, ...) behind a failed call). Origins come from
`@commentvia/util` (`getDefaultApiBaseUrl`, ...). Essential flows: covered by `packages/client/test/api.test.ts`.
