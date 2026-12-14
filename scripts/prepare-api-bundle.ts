/**
 * `bun run build` in packages/server (gate step `web:server:build`): the API's runnable bundle in
 * `packages/server/dist/bundle/` = a root `package.json` whose workspaces are the server and the workspace packages it
 * imports (dev dependencies and scripts stripped), a lockfile pruned from the repo's `bun.lock`, and their `src`/`lib`/
 * `drizzle` sources. `packages/server/scripts/release-api.ts` copies it into a versioned release directory on the host
 * and runs `bun install --frozen-lockfile --production` there.
 */
import { existsSync } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";

const monorepoRoot = resolve(import.meta.dirname, "..");
const packagesDir = resolve(monorepoRoot, "packages");
const apiRoot = resolve(packagesDir, "server");
const packageJson = await Bun.file(`${apiRoot}/package.json`).json();

// Product packages, then the kit modules the server imports at runtime (`@kit/watch` under kit/core/watch/js).
const workspaceGlobs = [
	"packages/*/package.json",
	"kit/core/*/package.json",
	"kit/core/*/*/package.json",
];

async function findWorkspacePackageDir(packageName: string) {
	for (const glob of workspaceGlobs) {
		for await (const packagePath of new Bun.Glob(glob).scan({
			cwd: monorepoRoot,
			onlyFiles: true,
		})) {
			const candidate = await Bun.file(
				resolve(monorepoRoot, packagePath),
			).json();
			if (candidate.name === packageName) {
				return resolve(monorepoRoot, packagePath.replace("/package.json", ""));
			}
		}
	}

	return undefined;
}

async function resolveWorkspaceDependencies(
	packageDir: string,
	visited = new Set<string>(),
) {
	const resolvedDir = resolve(packageDir);
	if (visited.has(resolvedDir)) {
		return visited;
	}

	visited.add(resolvedDir);

	const pkg = await Bun.file(`${resolvedDir}/package.json`).json();
	const dependencies = { ...pkg.dependencies, ...pkg.peerDependencies };

	for (const [name, version] of Object.entries(dependencies)) {
		if (typeof version !== "string" || !version.startsWith("workspace:")) {
			continue;
		}

		const dependencyDir = await findWorkspacePackageDir(name);
		if (dependencyDir) {
			await resolveWorkspaceDependencies(dependencyDir, visited);
		}
	}

	return visited;
}

const workspaceDependencyDirs = await resolveWorkspaceDependencies(apiRoot);
const workspacePackageDirs = [...workspaceDependencyDirs]
	.map((dir) => dir.replace(`${monorepoRoot}/`, ""))
	.sort();

const bundle = `${apiRoot}/dist/bundle`;
await rm(`${apiRoot}/dist`, { force: true, recursive: true });
await mkdir(bundle, { recursive: true });

const rootPackageJson = await Bun.file(`${monorepoRoot}/package.json`).json();
await Bun.write(
	`${bundle}/package.json`,
	`${JSON.stringify(
		{
			private: true,
			type: rootPackageJson.type,
			version: "0.0.0",
			workspaces: workspacePackageDirs,
		},
		null,
		"\t",
	)}\n`,
);

for (const packageDir of workspacePackageDirs) {
	await mkdir(`${bundle}/${packageDir}`, { recursive: true });

	const pkg = await Bun.file(
		`${monorepoRoot}/${packageDir}/package.json`,
	).json();
	const { devDependencies, scripts, ...installPackageJson } = pkg;
	// Workspace dependencies that are not found (type-only imports of other kit modules) are not installed.
	if (installPackageJson.dependencies) {
		installPackageJson.dependencies = Object.fromEntries(
			await Promise.all(
				Object.entries(
					installPackageJson.dependencies as Record<string, string>,
				).map(async ([name, version]) =>
					!version.startsWith("workspace:") ||
					(await findWorkspacePackageDir(name))
						? [name, version]
						: [],
				),
			).then((entries) => entries.filter((entry) => entry.length === 2)),
		);
	}
	await Bun.write(
		`${bundle}/${packageDir}/package.json`,
		`${JSON.stringify(
			{ ...installPackageJson, version: "0.0.0" },
			null,
			"\t",
		)}\n`,
	);

	const tsconfigPath = `${monorepoRoot}/${packageDir}/tsconfig.json`;
	if (existsSync(tsconfigPath)) {
		await Bun.$`cp ${tsconfigPath} ${bundle}/${packageDir}/tsconfig.json`;
	}
	// `kit` and `types`: the kit entries and SDK declarations of `@kit/watch`.
	for (const entry of ["src", "lib", "drizzle", "host", "kit", "types"]) {
		const sourcePath = `${monorepoRoot}/${packageDir}/${entry}`;
		if (existsSync(sourcePath)) {
			await Bun.$`cp -r ${sourcePath} ${bundle}/${packageDir}/${entry}`;
		}
	}
}

// `@kit/watch` reads the environment rules by relative path from kit/core/config (not a package).
if (workspacePackageDirs.includes("kit/core/watch/js")) {
	await mkdir(`${bundle}/kit/core/config`, { recursive: true });
	await Bun.$`cp -r ${monorepoRoot}/kit/core/config/src ${bundle}/kit/core/config/src`;
}

// `@kit/support-chat/server` reads the first-touch cookies by relative path from kit/core/attribution (not a package).
if (workspacePackageDirs.includes("kit/core/support-chat")) {
	await mkdir(`${bundle}/kit/core/attribution`, { recursive: true });
	await Bun.$`cp -r ${monorepoRoot}/kit/core/attribution/src ${bundle}/kit/core/attribution/src`;
}

await Bun.$`cp ${monorepoRoot}/bun.lock ${bundle}/bun.lock`;
await Bun.$`bun install --lockfile-only`.cwd(bundle).quiet();
await Bun.$`cp ${monorepoRoot}/tsconfig.base.json ${bundle}/tsconfig.base.json`;

console.log(`API bundle (${packageJson.version}): packages/server/dist/bundle`);
