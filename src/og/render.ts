import { render } from "@cf-wasm/og/workerd";
import { htmlToReact } from "@cf-wasm/og/html-to-react";
import { barlow500, barlow600, barlowCondensed600 } from "./fonts";
import { KV_ACCENT, SOFTMAX_ACCENT, WALL_SVG_GZ_B64 } from "./blackboard";

export interface OgCard {
	title: string;
	/** Short real metadata shown in the top-right pill (format, category, "series"). */
	pill?: string;
	/** Second piece of top-right metadata (date, part count). */
	meta?: string;
	/** One supporting line under the title (excerpt, definition, description). */
	line?: string;
	/** Path shown bottom-left, e.g. "sahil.fyi/notes/kv-cache". */
	url?: string;
}

function decodeBase64(b64: string): ArrayBuffer {
	const bin = atob(b64);
	const bytes = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
	return bytes.buffer;
}

type SatoriFont = {
	name: string;
	data: ArrayBuffer;
	weight: 400 | 500 | 600;
	style: "normal";
};

let fontCache: SatoriFont[] | null = null;
function fonts(): SatoriFont[] {
	if (!fontCache) {
		fontCache = [
			{
				name: "Barlow Condensed",
				data: decodeBase64(barlowCondensed600),
				weight: 600,
				style: "normal",
			},
			{ name: "Barlow", data: decodeBase64(barlow500), weight: 500, style: "normal" },
			{ name: "Barlow", data: decodeBase64(barlow600), weight: 600, style: "normal" },
		];
	}
	return fontCache;
}

function esc(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

function titleSize(title: string): number {
	const n = title.length;
	if (n <= 20) return 106;
	if (n <= 34) return 90;
	if (n <= 52) return 74;
	if (n <= 78) return 62;
	return 50;
}

function lineSize(line: string): number {
	return line.length > 130 ? 24 : 27;
}

function truncate(value: string, max: number): string {
	const clean = value.replace(/\s+/g, " ").trim();
	if (clean.length <= max) return clean;
	const cut = clean.slice(0, max - 1);
	const lastSpace = cut.lastIndexOf(" ");
	return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/* ------------------------------------------------------------------ */
/* The blackboard backdrop: one pre-built SVG (MathJax TeX formulas +  */
/* hand-drawn chalk sketches) stored gzipped in ./blackboard.ts. It's  */
/* identical on every card, so the scatter is baked at build time.     */
/* ------------------------------------------------------------------ */

function svgUri(svg: string): string {
	return `data:image/svg+xml;base64,${btoa(svg)}`;
}

let wallPromise: Promise<string> | null = null;
/** Data URI for the wall SVG, decoded lazily and cached per isolate. */
function wallUri(): Promise<string> {
	if (!wallPromise) {
		wallPromise = (async () => {
			const bytes = new Uint8Array(decodeBase64(WALL_SVG_GZ_B64));
			const stream = new Response(bytes).body!.pipeThrough(new DecompressionStream("gzip"));
			const svg = await new Response(stream).text();
			return svgUri(svg);
		})();
	}
	return wallPromise;
}

function accent(spec: { w: number; h: number; svg: string; rotate: number }, height: number): string {
	return `<img src="${svgUri(spec.svg)}" style="width:${((height * spec.w) / spec.h).toFixed(1)}px;height:${height}px;" />`;
}

async function cardHtml(card: OgCard): Promise<string> {
	const size = titleSize(card.title);
	const line = card.line ? truncate(card.line, 150) : "";
	const url = card.url || "sahil.fyi";
	const wall = await wallUri();

	return `<div style="display:flex;position:relative;width:1200px;height:630px;background:#f3f4f6;overflow:hidden;font-family:'Barlow';">
	<img src="${wall}" style="position:absolute;left:0;top:0;width:1200px;height:630px;" />

	<!-- soft paper wash on the left so the copy reads over the blackboard -->
	<div style="position:absolute;left:0;top:0;width:1200px;height:630px;background-image:linear-gradient(90deg, rgba(243,244,246,0.93) 0%, rgba(243,244,246,0.88) 30%, rgba(243,244,246,0.68) 50%, rgba(243,244,246,0.26) 72%, rgba(243,244,246,0) 94%);"></div>

	<!-- louder work on the board, sitting above the wash -->
	<div style="position:absolute;left:838px;top:134px;display:flex;background:#e6ff3d;padding:11px 18px;border-radius:8px;transform:rotate(${SOFTMAX_ACCENT.rotate}deg);">
		${accent(SOFTMAX_ACCENT, 40)}
	</div>
	<div style="position:absolute;left:744px;top:514px;display:flex;align-items:center;border:2px solid rgba(36,51,240,0.34);border-radius:12px;padding:9px 16px;transform:rotate(${KV_ACCENT.rotate}deg);">
		${accent(KV_ACCENT, 23)}
	</div>

	<div style="position:absolute;left:0;top:0;width:1200px;height:630px;display:flex;flex-direction:column;padding:52px 60px 42px;box-sizing:border-box;">
		<div style="display:flex;align-items:center;justify-content:space-between;">
			<div style="display:flex;align-items:center;">
				<div style="display:flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:12px;background:#0b0d11;color:#ffffff;font-family:'Barlow Condensed';font-weight:600;font-size:32px;line-height:1;margin-right:13px;">S</div>
				<div style="display:flex;font-family:'Barlow Condensed';font-weight:600;font-size:42px;line-height:1;color:#0b0d11;">sahil<span style="color:#2433f0;">.</span>fyi</div>
			</div>
			<div style="display:flex;align-items:center;">
				${
					card.pill
						? `<div style="display:flex;background:#2433f0;color:#ffffff;border-radius:10px;padding:10px 18px;font-size:24px;font-weight:600;line-height:1;margin-right:12px;">${esc(card.pill)}</div>`
						: ""
				}
				${
					card.meta
						? `<div style="display:flex;background:#ffffff;border:1px solid #dde1e8;border-radius:10px;padding:10px 16px;font-size:23px;font-weight:500;line-height:1;color:#59616e;">${esc(card.meta)}</div>`
						: ""
				}
			</div>
		</div>

		<div style="display:flex;flex:1;flex-direction:column;justify-content:center;padding:20px 0 16px;">
			<div style="display:flex;font-family:'Barlow Condensed';font-weight:600;font-size:${size}px;line-height:0.95;letter-spacing:-0.6px;color:#0b0d11;max-width:640px;">${esc(card.title)}</div>
			${
				line
					? `<div style="display:flex;font-size:${lineSize(line)}px;font-weight:500;line-height:1.32;color:#59616e;margin-top:20px;max-width:560px;">${esc(line)}</div>`
					: ""
			}
		</div>

		<div style="display:flex;align-items:center;">
			<div style="display:flex;width:46px;height:10px;border-radius:3px;background:#e6ff3d;margin-right:14px;"></div>
			<div style="display:flex;font-size:23px;font-weight:500;color:#59616e;">${esc(url)}</div>
		</div>
	</div>
</div>`;
}

/** Renders a 1200x630 PNG from the data on the OG card. */
export async function renderOg(card: OgCard): Promise<Uint8Array> {
	const html = await cardHtml(card);
	const result = await render(htmlToReact(html), {
		width: 1200,
		height: 630,
		fonts: fonts(),
		cache: false,
	}).asPng();
	return result.image;
}

export const OG_CACHE_HEADERS = {
	"Content-Type": "image/png",
	"Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
};
