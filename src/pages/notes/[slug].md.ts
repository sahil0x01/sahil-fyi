import type { APIRoute } from "astro";
import { decodeSlug, getEmDashEntry } from "emdash";
import { portableTextToPlainMarkdown } from "../../utils/portable-text-md";

export const GET: APIRoute = async ({ params, site, url }) => {
	const slug = decodeSlug(params.slug);
	if (!slug) {
		return new Response("Not found", { status: 404 });
	}

	const { entry: post } = await getEmDashEntry("posts", slug);
	if (!post) {
		return new Response("Not found", { status: 404 });
	}

	const origin = (site ?? new URL(url.origin)).origin;
	const tags = (post.data.terms?.tag ?? []).map((t) => t.slug);
	const format = (post.data.terms?.category ?? [])[0]?.slug;
	const published = post.data.publishedAt?.toISOString().slice(0, 10) ?? "";

	const frontmatter = [
		"---",
		`title: "${post.data.title.replaceAll('"', '\\"')}"`,
		`url: ${origin}/notes/${post.id}`,
		...(published ? [`published: ${published}`] : []),
		...(format ? [`format: ${format}`] : []),
		...(tags.length > 0 ? [`tags: [${tags.join(", ")}]`] : []),
		...(post.data.excerpt ? [`summary: "${post.data.excerpt.replaceAll('"', '\\"')}"`] : []),
		"---",
		"",
		`# ${post.data.title}`,
		"",
		portableTextToPlainMarkdown(post.data.content),
	].join("\n");

	return new Response(frontmatter, {
		headers: {
			"Content-Type": "text/markdown; charset=utf-8",
			"Cache-Control": "public, max-age=1800",
		},
	});
};
