import type { APIRoute } from "astro";
import { getEmDashCollection, getTermsForEntries } from "emdash";

/**
 * Ready-to-paste Markdown digest of notes published in the last N days
 * (default 7) for pasting into a weekly Substack post.
 */
export const GET: APIRoute = async ({ site, url }) => {
	const origin = (site ?? new URL(url.origin)).origin;
	const days = Math.max(1, Math.min(90, Number(url.searchParams.get("days") || "7")));
	const sinceMs = Date.now() - days * 24 * 60 * 60 * 1000;

	const { entries: posts } = await getEmDashCollection("posts", {
		orderBy: { published_at: "desc" },
		limit: 50,
	});

	const recent = posts.filter((p) => (p.data.publishedAt?.getTime() ?? 0) >= sinceMs);
	const catsByEntry = await getTermsForEntries(
		"posts",
		recent.map((p) => p.data.id),
		"category",
	);

	const lines: string[] = [
		`# sahil.fyi — Weekly Notes (${recent.length})`,
		"",
		...(recent.length === 0
			? [`No notes published in the last ${days} days.`]
			: recent.flatMap((p) => {
					const fmt = (catsByEntry.get(p.data.id) ?? [])[0]?.slug;
					const noteUrl = `${origin}/notes/${p.id}`;
					return [
						`### [${p.data.title}](${noteUrl})${fmt ? ` *(${fmt})*` : ""}`,
						...(p.data.excerpt ? [p.data.excerpt] : []),
						"",
					];
				})),
		`---`,
		`Read all notes at [${origin}/notes](${origin}/notes).`,
	];

	return new Response(lines.join("\n"), {
		headers: {
			"Content-Type": "text/markdown; charset=utf-8",
			"Cache-Control": "no-store",
		},
	});
};
