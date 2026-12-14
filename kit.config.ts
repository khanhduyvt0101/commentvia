import { defineConfig } from "./kit/core/config/src/index.ts";

// What is installed lives in .kit/manifest.json. This file holds choices and overrides only.
// CommentVia keeps its API on Bun + Postgres (launchd job on the owner's Mac mini) and adds packages the web pack does not have:
// `contract` (oRPC contract) and `api-client` (typed client + URLs); the website/app deploy scripts live in the
// website package (.kit/customizations.md). Their checks are declared here; the pack's steps keep their ids and run
// the ported packages' own `typecheck`, `test` and `build` scripts.
const shared = ["packages/util/**", "packages/contract/**", "packages/api-client/**", "bun.lock", "package.json"];
const websiteInputs = ["packages/website/**", ...shared, "kit/core/rollout/**", "!packages/website/dist/**"];
const clientInputs = [
  "packages/client/**",
  ...shared,
  "!packages/client/build/**",
  "!packages/client/.react-router/**",
];

const libTypecheck = (name: string) => ({
  id: `${name}:typecheck`,
  run: "bun run typecheck",
  cwd: `packages/${name}`,
  inputs: [`packages/${name}/**`, ...shared],
});
const utilTest = { id: "util:test", run: "bun test", cwd: "packages/util", inputs: ["packages/util/**"] };
// The production bundle check the old CI ran: no localhost origin, the production URLs present.
const verifyBuild = {
  id: "verify:build",
  run: "bun run verify:build:prod",
  inputs: [...websiteInputs, ...clientInputs, "scripts/verify-prod-build.ts"],
  after: ["web:website:build", "web:client:build"],
};

export default defineConfig({
  // Support chat desk: gate step `support-chat:csp` checks that every header source (`public/_headers`) allows it.
  supportDesk: "https://support.khanhduy.com",
  gates: {
    fast: [libTypecheck("contract"), libTypecheck("api-client"), utilTest],
    full: [
      {
        id: "typecheck",
        run: "bunx tsc --noEmit",
        inputs: ["kit.config.ts", "tsconfig.json", "kit/core/config/**"],
      },
      libTypecheck("contract"),
      libTypecheck("api-client"),
      utilTest,
      verifyBuild,
    ],
    deploy: [verifyBuild],
    steps: {
      // Real outputs of the ported builds (the pack's defaults are a Worker bundle and Vite's dist/).
      "web:server:build": { outputs: ["packages/server/dist"] },
      "web:website:build": { outputs: ["packages/website/dist"] },
      "web:client:build": { outputs: ["packages/client/build/client"] },
      // The pack's website test step (kit 0.2.6) runs the website's own tests; it also reads the shared packages.
      "web:website:test": { inputs: websiteInputs },
      // The deploy plan of the website + app Workers lives in the website package (the API is not a Worker).
      "web:deploy:plan": {
        run: "bun scripts/deploy.ts production --dry-run",
        cwd: "packages/website",
        inputs: [...websiteInputs, ...clientInputs],
      },
    },
  },
  // services: { watch: { url: "https://watch.commentvia.com", tokenEnv: "WATCH_READ_TOKEN" } },
  // Autopilot (skills kit-agent-host, kit-autopilot-setup, kit-reporting; API: kit/core/autopilot/README.md).
  // Declared and dry-run only; no scheduler entry exists (enabling is a human step: .kit/human-checklist.md).
  // Owner rule: nothing reaches main or production without his OK, so jobs stop at a PR (merge "pr", no deploy).
  autopilot: {
    agent: {
      // Hermes Agent one-shot mode (kit-agent-host); the runner runs this through a shell.
      command: 'hermes --usage-file {usage_file} -t {toolsets} -z "$(cat {prompt_file})"',
      toolsets: ["terminal", "file"],
    },
    jobs: [
      {
        id: "bugfix",
        kind: "bugfix",
        schedule: "17 */6 * * *",
        merge: "pr",
        deploy: false,
        maxTurns: 100,
        timeoutMin: 60,
      },
      { id: "kit-update", kind: "kit-update", schedule: "weekly mon 02:47", merge: "pr" },
    ],
  },
});
