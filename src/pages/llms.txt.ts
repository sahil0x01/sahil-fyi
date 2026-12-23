import type { APIRoute } from "astro";
import { getEmDashCollection, getTaxonomyTerms } from "emdash";

export const GET: APIRoute = async ({ site, url }) => {
	const origin = (site ?? new URL(url.origin)).origin;

	const [postsRes, glossaryRes, seriesTerms] = await Promise.all([
		getEmDashCollection("posts", {
			orderBy: { published_at: "desc" },
			limit: 100,
		}),
		getEmDashCollection("glossary", { limit: 200 }).catch(() => ({ entries: [] })),
		getTaxonomyTerms("series", { includeCounts: false }).catch(() => []),
	]);

	const lines: string[] = [
		"# Sahil (sahil.fyi)",
		"",
		"> Personal portfolio, technical glossary, and daily engineering notes by Sahil — covering TypeScript, Rust, Odin, LLM inference, GPUs, math, and systems.",
		"",
		"## Core Pages",
		`- [Home & Projects](${origin}/): Portfolio featuring prefill.here, lofi-skylines, and Odin by Example.`,
		`- [Notes Stream](${origin}/notes): Chronological log of TILs, lab notes, links, and essays.`,
		`- [Series](${origin}/series): ${seriesTerms.length} ordered multi-part reading trails.`,
		`- [Glossary](${origin}/glossary): ${glossaryRes.entries.length} reusable definitions for technical terms.`,
		`- [Full Markdown Corpus](${origin}/llms-full.txt): All published notes and glossary definitions in a single Markdown document.`,
		`- [RSS Feed](${origin}/rss.xml): XML feed of latest notes.`,
		...(seriesTerms.length > 0
			? [
					"",
					"## Series",
					...seriesTerms.map(
						(s) =>
							`- [${s.label}](${origin}/series/${s.slug})${s.description ? `: ${s.description}` : ""}`,
					),
				]
			: []),
		"",
		"## Published Notes (Markdown)",
	];

	for (const post of postsRes.entries) {
		const desc = post.data.excerpt ? `: ${post.data.excerpt}` : "";
		lines.push(`- [${post.data.title}](${origin}/notes/${post.id}.md)${desc}`);
	}

	return new Response(lines.join("\n"), {
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
			"Cache-Control": "public, max-age=1800",
		},
	});
};
