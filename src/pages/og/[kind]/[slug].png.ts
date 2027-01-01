import type { APIRoute } from "astro";
import {
	decodeSlug,
	getEmDashCollection,
	getEmDashEntry,
	getTaxonomyTermsWithCacheHint,
} from "emdash";
import { OG_CACHE_HEADERS, renderOg } from "../../../og/render";
import { getReadingTime } from "../../../utils/reading-time";
import { sortSeriesPosts } from "../../../utils/series";

export const prerender = false;

function fmtDate(date: Date | null | undefined): string {
	return date ? date.toISOString().slice(0, 10) : "";
}

export const GET: APIRoute = async ({ params }) => {
	const kind = params.kind;
	const rawSlug = params.slug;
	const slug = decodeSlug(rawSlug);
	if (!slug || !kind) return new Response("Not found", { status: 404 });

	try {
		if (kind === "notes") {
			const { entry: post, error } = await getEmDashEntry("posts", slug);
			if (error) throw error;
			if (!post) return new Response("Not found", { status: 404 });
			const format = (post.data.terms?.category ?? [])[0]?.slug ?? "";
			const mins = getReadingTime(post.data.content);
			const meta = [fmtDate(post.data.publishedAt), mins ? `${mins} min` : ""]
				.filter(Boolean)
				.join(" · ");
			const png = await renderOg({
				title: post.data.title,
				pill: format || undefined,
				meta,
				line: post.data.excerpt || undefined,
				url: `sahil.fyi/notes/${post.id}`,
			});
			return new Response(png as unknown as BodyInit, { headers: OG_CACHE_HEADERS });
		}

		if (kind === "glossary") {
			const { entry, error } = await getEmDashEntry("glossary", slug);
			if (error) throw error;
			if (!entry) return new Response("Not found", { status: 404 });
			const data = entry.data as unknown as Record<string, unknown>;
			const term = String(data.term || entry.id);
			const definition = String(data.definition || "");
			const category = (data.category as string | undefined) || "";
			const png = await renderOg({
				title: term,
				pill: category ? category.toLowerCase() : "glossary",
				meta: "glossary",
				line: definition || undefined,
				url: `sahil.fyi/glossary/${entry.id}`,
			});
			return new Response(png as unknown as BodyInit, { headers: OG_CACHE_HEADERS });
		}

		if (kind === "series") {
			const terms = await getTaxonomyTermsWithCacheHint("series", {
				includeCounts: false,
			}).catch(() => ({ data: [] as { slug: string; label: string; description?: string | null }[] }));
			const term = terms.data.find((t) => t.slug === slug);
			if (!term) return new Response("Not found", { status: 404 });
			const posts = await getEmDashCollection("posts", {
				where: { series: term.slug },
				limit: 100,
			});
			const ordered = sortSeriesPosts(posts.entries);
			const png = await renderOg({
				title: term.label,
				pill: "series",
				meta: `${ordered.length} ${ordered.length === 1 ? "part" : "parts"}`,
				line: term.description || undefined,
				url: `sahil.fyi/series/${term.slug}`,
			});
			return new Response(png as unknown as BodyInit, { headers: OG_CACHE_HEADERS });
		}
	} catch (error) {
		console.error("[og] card failed", kind, slug, error);
	}

	return new Response("Not found", { status: 404 });
};
