import { render } from "@cf-wasm/og/workerd";
import { htmlToReact } from "@cf-wasm/og/html-to-react";
import { barlow500, barlow600, barlowCondensed600, stixTwoMath } from "./fonts";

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
			{ name: "STIX Two Math", data: decodeBase64(stixTwoMath), weight: 400, style: "normal" },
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
/* The wall: a scratchpad of formulas from the notes (inference, math, */
/* systems) scattered across the card like working on a blackboard.    */
/* ------------------------------------------------------------------ */

const EQUATIONS = [
	"softmax(QK^T / √d_k) V",
	"α_ij = e^{s_ij} / Σ_j e^{s_ij}",
	"KV = 2 · L · H_kv · d_head · T · b",
	"2 · 32 · 8 · 128 · 4096 · 2 B",
	"≈ 512 MB",
	"H(X) = −Σ p(x) log₂ p(x)",
	"KL(p‖q) = Σ p log(p/q)",
	"P(A|B) = P(B|A) · P(A) / P(B)",
	"σ(z) = 1 / (1 + e^{−z})",
	"dL/dw = (dL/dy) · (dy/dw)",
	"Δw = −η ∇L",
	"L = −Σ y log ŷ",
	"PPL = e^{−1/N Σ log p}",
	"ŷ = argmax p",
	"‖x‖₂ = √Σ x_i²",
	"cos θ = (u·v) / (‖u‖‖v‖)",
	"det(A − λI) = 0",
	"tr(AB) = tr(BA)",
	"rank(AB) ≤ min(rank A, rank B)",
	"Σ w_i x_i + b",
	"y = f(Wx + b)",
	"p = softmax(z / T)",
	"d_k = d_model / h",
	"M = Q K^T",
	"Y = A V",
	"n! = n · (n − 1)!",
	"∫₀^∞ e^{−x²} dx = √π / 2",
	"∑ 1/k² = π² / 6",
	"e^{iπ} + 1 = 0",
	"∂²u/∂t² = c² ∇²u",
	"Var(X) = E[X²] − E[X]²",
	"O(1)  O(log n)  O(n log n)  O(n²)",
	"f(n) = Θ(n log n)",
	"2ⁿ ≥ n²",
	"x = (x + y) mod m",
	"a ⊕ b",
	"x ⊗ y",
	"mask & (1 << 3)",
	"sizeof(Node) = 24",
	"0x7f 45 4c 46",
	"T = 4096, d = 128",
	"θ = arctan(y / x)",
	"a² + b² = c²",
	"Σ_j α_ij v_j",
	"log(ab) = log a + log b",
	"e^{x+y} = eˣ · eʸ",
];

// Deterministic pseudo-random so every card gets the same, hand-tuned feel.
function mulberry32(seed: number) {
	let a = seed;
	return () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

interface WallTerm {
	text: string;
	x: number;
	y: number;
	size: number;
	rotate: number;
	color: "ink" | "blue" | "hi";
	alpha: number;
	ring?: boolean;
}

function buildWall(): WallTerm[] {
	const rand = mulberry32(0x5a4121);
	const terms: WallTerm[] = [];
	// Scribbles live where the card is visible: from just under the fade to the
	// right edge. A few sneak further left so the fade has something to chew on.
	const x0 = 300;

	// Draw from a shuffled pool so the same formula doesn't land twice in a row.
	const pool = [...EQUATIONS];
	const shuffle = () => {
		for (let i = pool.length - 1; i > 0; i--) {
			const j = Math.floor(rand() * (i + 1));
			[pool[i], pool[j]] = [pool[j], pool[i]];
		}
	};
	shuffle();
	let poolIndex = 0;
	const nextEquation = () => {
		if (poolIndex >= pool.length) {
			shuffle();
			poolIndex = 0;
		}
		return pool[poolIndex++];
	};

	const cols = 5;
	const rows = 6;
	const cellW = (1200 - x0) / cols;
	const cellH = 630 / rows;

	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			const count = rand() > 0.58 ? 2 : 1;
			for (let k = 0; k < count; k++) {
				const text = nextEquation();
				const size = [15, 17, 20, 24, 28, 34, 42][Math.floor(rand() * 7)];
				const rotate = Math.round((rand() * 14 - 7) * 10) / 10;
				const color: WallTerm["color"] = rand() > 0.68 ? "blue" : "ink";
				const alpha = color === "blue" ? 0.2 + rand() * 0.22 : 0.11 + rand() * 0.15;
				terms.push({
					text,
					x: Math.round(x0 + c * cellW + rand() * cellW * 0.55 - 16),
					y: Math.round(r * cellH + rand() * cellH * 0.52 - 6 + k * 24),
					size,
					rotate,
					color,
					alpha: Math.round(alpha * 100) / 100,
				});
			}
		}
	}

	// Loud ones so it reads as a real working board, not wallpaper.
	terms.push(
		{ text: "softmax(QK^T / √d_k)V", x: 846, y: 152, size: 30, rotate: -4, color: "hi", alpha: 1 },
		{ text: "dL/dw = (dL/dy)(dy/dw)", x: 640, y: 300, size: 24, rotate: 4, color: "blue", alpha: 0.55 },
		{ text: "KV = 2·L·H_kv·d·T·b", x: 762, y: 494, size: 22, rotate: -3, color: "blue", alpha: 0.5, ring: true },
		{ text: "H(X) = −Σ p log₂ p", x: 646, y: 158, size: 20, rotate: 5, color: "ink", alpha: 0.3 },
		{ text: "O(n² d)", x: 1016, y: 330, size: 46, rotate: -7, color: "blue", alpha: 0.22 },
		{ text: "≈ 512 MB", x: 932, y: 566, size: 19, rotate: 3, color: "ink", alpha: 0.3 },
	);
	return terms;
}

let wallCache: WallTerm[] | null = null;
function wall(): WallTerm[] {
	if (!wallCache) wallCache = buildWall();
	return wallCache;
}

function wallHtml(): string {
	return wall()
		.map((w) => {
			const color =
				w.color === "hi"
					? "#10140a"
					: w.color === "blue"
						? `rgba(36,51,240,${w.alpha})`
						: `rgba(11,13,17,${w.alpha})`;
			const bg = w.color === "hi" ? "background:#e6ff3d;padding:2px 10px;border-radius:7px;" : "";
			const ring = w.ring
				? "border:2px solid rgba(36,51,240,0.34);border-radius:12px;padding:6px 12px;"
				: "";
			return `<div style="position:absolute;left:${w.x}px;top:${w.y}px;display:flex;font-family:'STIX Two Math';font-weight:400;font-size:${w.size}px;line-height:1;color:${color};${bg}${ring}white-space:nowrap;transform:rotate(${w.rotate}deg);">${esc(w.text)}</div>`;
		})
		.join("");
}

function cardHtml(card: OgCard): string {
	const size = titleSize(card.title);
	const line = card.line ? truncate(card.line, 150) : "";
	const url = card.url || "sahil.fyi";

	return `<div style="display:flex;position:relative;width:1200px;height:630px;background:#f3f4f6;overflow:hidden;font-family:'Barlow';">
	${wallHtml()}

	<!-- fade the wall into clean paper on the left, where the title sits -->
	<div style="position:absolute;left:0;top:0;width:1200px;height:630px;background-image:linear-gradient(90deg, #f3f4f6 0%, #f3f4f6 36%, rgba(243,244,246,0.9) 48%, rgba(243,244,246,0.58) 62%, rgba(243,244,246,0.14) 80%, rgba(243,244,246,0) 100%);"></div>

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
