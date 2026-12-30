import type { APIRoute } from "astro";
import { getEmDashCollection, getTaxonomyTerms } from "emdash";

export const GET: APIRoute = async ({ site, url }) => {
	const origin = (site ?? new URL(url.origin)).origin;

	const [postsRes, glossaryRes, tags, seriesTerms] = await Promise.all([
		getEmDashCollection("posts", {
			orderBy: { published_at: "desc" },
			limit: 500,
		}),
		getEmDashCollection("glossary", { limit: 200 }).catch(() => ({ entries: [] })),
		getTaxonomyTerms("tag", { includeCounts: true }).catch(() => []),
		getTaxonomyTerms("series", { includeCounts: true }).catch(() => []),
	]);

	const urls: { loc: string; lastmod?: string; priority: string }[] = [
		{ loc: `${origin}/`, priority: "1.0" },
		{ loc: `${origin}/notes`, priority: "0.9" },
		{ loc: `${origin}/series`, priority: "0.8" },
		{ loc: `${origin}/glossary`, priority: "0.8" },
	];

	for (const g of glossaryRes.entries) {
		const lastmod = (g.data.updatedAt ?? g.data.publishedAt)?.toISOString();
		urls.push({
			loc: `${origin}/glossary/${g.id}`,
			lastmod,
			priority: "0.7",
		});
	}

	for (const s of seriesTerms) {
		if ((s.count ?? 0) === 0) continue;
		urls.push({
			loc: `${origin}/series/${s.slug}`,
			priority: "0.7",
		});
	}

	for (const post of postsRes.entries) {
		const lastmod = (post.data.updatedAt ?? post.data.publishedAt)?.toISOString();
		urls.push({
			loc: `${origin}/notes/${post.id}`,
			lastmod,
			priority: "0.8",
		});
	}

	for (const tag of tags) {
		if ((tag.count ?? 0) === 0) continue;
		urls.push({
			loc: `${origin}/tag/${tag.slug}`,
			priority: "0.5",
		});
	}

	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
	.map(
		(u) => `  <url>
    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ""}
    <priority>${u.priority}</priority>
  </url>`,
	)
	.join("\n")}
</urlset>`;

	return new Response(xml, {
		headers: {
			"Content-Type": "application/xml; charset=utf-8",
			"Cache-Control": "public, max-age=3600",
		},
	});
};
