import {
	createHighlighter,
	createJavaScriptRegexEngine,
	type Highlighter,
	type LanguageRegistration,
} from "shiki";
import grammar from "./blood.tmLanguage.json";

/**
 * Shiki does not ship a Blood grammar, so we register the one from the
 * compiler repository (editors/textmate/blood.tmLanguage.json) ourselves.
 * The JavaScript regex engine is used because the Oniguruma WASM engine is
 * not available in the Workers runtime and in dev (miniflare).
 */
let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter(): Promise<Highlighter> {
	if (!highlighterPromise) {
		const blood = { ...grammar, name: "blood" } as unknown as LanguageRegistration;
		highlighterPromise = createHighlighter({
			themes: ["github-light", "github-dark-default"],
			langs: [blood],
			engine: createJavaScriptRegexEngine(),
		});
	}
	return highlighterPromise;
}

export async function highlightBlood(code: string): Promise<string> {
	const highlighter = await getHighlighter();
	return highlighter.codeToHtml(code, {
		lang: "blood",
		themes: { light: "github-light", dark: "github-dark-default" },
		defaultColor: false,
	});
}
