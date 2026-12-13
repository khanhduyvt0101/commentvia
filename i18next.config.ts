import { defineConfig } from "i18next-cli";

const locales = ["en", "vi", "es", "zh", "hi", "ar", "pt", "fr", "de", "ja"];

export default defineConfig({
	locales,
	extract: {
		input: ["packages/client/app/**/*.{ts,tsx}"],
		ignore: [
			"**/node_modules/**",
			"**/.react-router/**",
			"packages/client/app/components/ui/**",
			"packages/client/app/locales/**",
			"packages/client/app/types/**",
		],
		output: "packages/client/app/locales/{{language}}/{{namespace}}.json",
		defaultNS: "translation",
		keySeparator: ".",
		nsSeparator: ":",
		functions: ["t", "*.t", "i18n.t"],
		transComponents: ["Trans", "Translation"],
		useTranslationNames: ["useTranslation"],
		sort: true,
		indentation: "\t",
		primaryLanguage: "en",
		secondaryLanguages: locales.filter((locale) => locale !== "en"),
		defaultValue: "",
		removeUnusedKeys: false,
		outputFormat: "json",
		preservePatterns: [
			"authUi.*",
			"days.*",
			"replies.*",
			"ruleNames.*",
			"status.*",
			"time.*",
		],
		warnOnConflicts: "warn",
	},
	lint: {
		checkInterpolationParams: true,
		ignoredAttributes: ["aria-label", "className", "data-slot"],
		ignoredTags: ["code", "pre"],
	},
	types: {
		input: "packages/client/app/locales/en/*.json",
		basePath: "packages/client/app/locales/en",
		output: "packages/client/app/types/i18next.d.ts",
		resourcesFile: "packages/client/app/types/resources.d.ts",
	},
});
