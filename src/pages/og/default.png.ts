import type { APIRoute } from "astro";
import { OG_CACHE_HEADERS, renderOg } from "../../og/render";

export const prerender = false;

export const GET: APIRoute = async () => {
	try {
		const png = await renderOg({
			title: "Building in public, thinking in systems.",
			line: "Notes on systems, inference and programming languages.",
			url: "sahil.fyi",
		});
		return new Response(png as unknown as BodyInit, { headers: OG_CACHE_HEADERS });
	} catch (error) {
		console.error("[og] default card failed", error);
		return new Response("OG image unavailable", { status: 500 });
	}
};
