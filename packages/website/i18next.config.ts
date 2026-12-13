import { defineConfig } from "i18next-cli";

const locales = ["en", "vi", "es", "zh", "hi", "ar", "pt", "fr", "de", "ja"];

export default defineConfig({
	locales,
	extract: {
		input: ["packages/website/src/**/*.{ts,tsx}"],
		ignore: [
			"**/node_modules/**",
			"packages/website/src/locales/**",
			"packages/website/src/types/**",
		],
		output: "packages/website/src/locales/{{language}}/{{namespace}}.json",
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
		warnOnConflicts: "warn",
	},
	lint: {
		checkInterpolationParams: true,
		ignoredAttributes: ["aria-label", "className", "data-slot"],
		ignoredTags: ["code", "pre"],
	},
	types: {
		input: "packages/website/src/locales/en/*.json",
		basePath: "packages/website/src/locales/en",
		output: "packages/website/src/types/i18next.d.ts",
		resourcesFile: "packages/website/src/types/resources.d.ts",
	},
});
