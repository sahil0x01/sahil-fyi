import { render } from "@cf-wasm/og/workerd";
import { htmlToReact } from "@cf-wasm/og/html-to-react";
import { barlow500, barlow600, barlowCondensed600 } from "./fonts";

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
	weight: 500 | 600;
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
	if (n <= 24) return 122;
	if (n <= 40) return 104;
	if (n <= 62) return 86;
	if (n <= 92) return 70;
	return 56;
}

function lineSize(line: string): number {
	return line.length > 120 ? 25 : 28;
}

function truncate(value: string, max: number): string {
	const clean = value.replace(/\s+/g, " ").trim();
	if (clean.length <= max) return clean;
	const cut = clean.slice(0, max - 1);
	const lastSpace = cut.lastIndexOf(" ");
	return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

function cardHtml(card: OgCard): string {
	const size = titleSize(card.title);
	const line = card.line ? truncate(card.line, 170) : "";
	const url = card.url || "sahil.fyi";

	return `<div style="display:flex;flex-direction:column;width:1200px;height:630px;background:#f3f4f6;padding:56px 64px 46px;box-sizing:border-box;font-family:'Barlow';">
	<div style="display:flex;align-items:center;justify-content:space-between;">
		<div style="display:flex;align-items:center;">
			<div style="display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:12px;background:#0b0d11;color:#ffffff;font-family:'Barlow Condensed';font-weight:600;font-size:33px;line-height:1;margin-right:14px;">S</div>
			<div style="display:flex;font-family:'Barlow Condensed';font-weight:600;font-size:43px;line-height:1;color:#0b0d11;">sahil<span style="color:#2433f0;">.</span>fyi</div>
		</div>
		<div style="display:flex;align-items:center;">
			${
				card.pill
					? `<div style="display:flex;background:#2433f0;color:#ffffff;border-radius:10px;padding:10px 18px;font-size:25px;font-weight:600;line-height:1;margin-right:16px;">${esc(card.pill)}</div>`
					: ""
			}
			${
				card.meta
					? `<div style="display:flex;font-size:25px;font-weight:500;line-height:1;color:#59616e;">${esc(card.meta)}</div>`
					: ""
			}
		</div>
	</div>

	<div style="display:flex;flex:1;flex-direction:column;justify-content:center;padding:24px 0 18px;">
		<div style="display:flex;font-family:'Barlow Condensed';font-weight:600;font-size:${size}px;line-height:0.96;letter-spacing:-0.6px;color:#0b0d11;max-width:1070px;">${esc(card.title)}</div>
		${
			line
				? `<div style="display:flex;font-size:${lineSize(line)}px;font-weight:500;line-height:1.32;color:#59616e;margin-top:22px;max-width:920px;">${esc(line)}</div>`
				: ""
		}
	</div>

	<div style="display:flex;align-items:center;justify-content:space-between;border-top:2px solid #dde1e8;padding-top:20px;">
		<div style="display:flex;align-items:center;">
			<div style="display:flex;width:46px;height:10px;border-radius:3px;background:#e6ff3d;margin-right:14px;"></div>
			<div style="display:flex;font-size:23px;font-weight:500;color:#59616e;">${esc(url)}</div>
		</div>
		<div style="display:flex;font-size:23px;font-weight:600;color:#2433f0;">Notes, glossary and series</div>
	</div>
</div>`;
}

/** Renders a 1200x630 PNG from the data on the OG card. */
export async function renderOg(card: OgCard): Promise<Uint8Array> {
	const result = await render(htmlToReact(cardHtml(card)), {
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
