import type { APIRoute } from "astro";

export const GET: APIRoute = async ({ site, url }) => {
	const origin = (site ?? new URL(url.origin)).origin;

	const body = [
		"User-agent: *",
		"Allow: /",
		"Disallow: /_emdash/",
		"",
		"# Answer Engines & LLM Crawlers",
		"User-agent: GPTBot",
		"Allow: /",
		"Disallow: /_emdash/",
		"",
		"User-agent: OAI-SearchBot",
		"Allow: /",
		"Disallow: /_emdash/",
		"",
		"User-agent: ClaudeBot",
		"Allow: /",
		"Disallow: /_emdash/",
		"",
		"User-agent: PerplexityBot",
		"Allow: /",
		"Disallow: /_emdash/",
		"",
		`Sitemap: ${origin}/sitemap.xml`,
		`# LLM index: ${origin}/llms.txt`,
	].join("\n");

	return new Response(body, {
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
			"Cache-Control": "public, max-age=3600",
		},
	});
};
