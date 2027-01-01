import type { APIRoute } from "astro";
import { getEmDashCollection } from "emdash";
import { portableTextToPlainMarkdown } from "../utils/portable-text-md";

export const GET: APIRoute = async ({ site, url }) => {
	const origin = (site ?? new URL(url.origin)).origin;

	const [postsRes, glossaryRes] = await Promise.all([
		getEmDashCollection("posts", {
			orderBy: { published_at: "desc" },
			limit: 200,
		}),
		getEmDashCollection("glossary", { limit: 200 }).catch(() => ({ entries: [] })),
	]);

	const sections: string[] = [
		"# Sahil · sahil.fyi (Full Corpus)",
		`Source: ${origin}`,
		"",
		"## Glossary",
	];

	for (const g of glossaryRes.entries) {
		const data = g.data as unknown as Record<string, unknown>;
		const term = String(data.term || g.id);
		const def = String(data.definition || "");
		const aliases = typeof data.aliases === "string" && data.aliases ? ` (also: ${data.aliases})` : "";
		sections.push(`- **${term}**${aliases}: ${def}`);
	}

	sections.push("", "## Notes");

	for (const post of postsRes.entries) {
		const date = post.data.publishedAt?.toISOString().slice(0, 10) ?? "";
		sections.push(
			`### ${post.data.title}`,
			`URL: ${origin}/notes/${post.id}`,
			...(date ? [`Published: ${date}`] : []),
			...(post.data.excerpt ? [`Summary: ${post.data.excerpt}`] : []),
			"",
			portableTextToPlainMarkdown(post.data.content),
			"",
			"---",
		);
	}

	return new Response(sections.join("\n"), {
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
			"Cache-Control": "public, max-age=1800",
		},
	});
};
