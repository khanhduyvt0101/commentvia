# contract

The oRPC contract (zod schemas + routes) shared by the API (`packages/server/src/router`) and its callers
(`packages/api-client`). Change the contract first, then the handler, then the caller; keep old fields so deployed apps
keep working. Essential flows: none (covered by `packages/server/test/rpc.test.ts`).
