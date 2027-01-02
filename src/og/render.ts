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
/* The wall: a faded blackboard. A dense, hand-scattered field of      */
/* formulas and small geometric sketches from the notes (inference,    */
/* math, systems), the way a working chalkboard fills up from edge to  */
/* edge. Everything sits low-contrast so the card copy stays on top.   */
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
	"lim x→0 (1 − cos x) / x",
	"lim x→0 sin 3x / (x² − 1)",
	"lim x→1 (1 − x³) / (x² − 1)",
	"(ln x)′ = 1 / x",
	"(√x)′ = 1 / (2√x)",
	"∫ xⁿ dx = xⁿ⁺¹ / (n + 1)",
	"∫ dt / cos²t = tan t + C",
	"∫ e^t dt = e^t + C",
	"∫ (ln x) / x dx = ½ ln²x + C",
	"d/dt (e^{−t²}) = −2t e^{−t²}",
	"(1 − cos x)′ = sin x",
	"√(1 − t²) / x²",
	"4x + 10 / (x² + 1)",
	"1 − 5x / x² + 6 / x³",
	"x − y − 1 = 0",
	"z = x² + y²",
	"y = x³ − 3x + 2",
	"α · c / c = a",
	"1/x dx = d(ln x)",
	"f(x) = Σ a_n (x − x₀)ⁿ",
	"‖u + v‖ ≤ ‖u‖ + ‖v‖",
	"∫∫ f(x, y) dA",
	"∂f/∂x = 2xy",
	"∮ F · dr = ∬ curl F · dS",
];

const SCRIBBLE_COLORS = {
	ink: (a: number) => `rgba(11,13,17,${a})`,
	blue: (a: number) => `rgba(36,51,240,${a})`,
};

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
	const rand = mulberry32(0x5a4140);
	const terms: WallTerm[] = [];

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

	// The whole card is the board: an even scatter from edge to edge.
	const cols = 8;
	const rows = 6;
	const cellW = 1200 / cols;
	const cellH = 630 / rows;
	const sizes = [13, 14, 16, 18, 20, 23, 26];

	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			const count = rand() > 0.46 ? 2 : 1;
			for (let k = 0; k < count; k++) {
				const text = nextEquation();
				const size = sizes[Math.floor(rand() * sizes.length)];
				const rotate = Math.round((rand() * 10 - 5) * 10) / 10;
				const color: WallTerm["color"] = rand() > 0.66 ? "blue" : "ink";
				const alpha = color === "blue" ? 0.15 + rand() * 0.17 : 0.12 + rand() * 0.14;
				terms.push({
					text,
					x: Math.round(c * cellW + rand() * cellW * 0.52 - 14),
					y: Math.round(r * cellH + rand() * cellH * 0.56 - 8 + k * 24),
					size,
					rotate,
					color,
					alpha: Math.round(alpha * 100) / 100,
				});
			}
		}
	}

	// A couple of louder marks so it reads as a real working board.
	terms.push(
		{ text: "softmax(QK^T / √d_k)V", x: 846, y: 152, size: 30, rotate: -4, color: "hi", alpha: 1 },
		{ text: "dL/dw = (dL/dy)(dy/dw)", x: 652, y: 306, size: 23, rotate: 4, color: "blue", alpha: 0.5 },
		{ text: "KV = 2·L·H_kv·d·T·b", x: 762, y: 494, size: 22, rotate: -3, color: "blue", alpha: 0.5, ring: true },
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

/* ------------------------------------------------------------------ */
/* Chalk sketches: small line drawings in the margins of the board.    */
/* ------------------------------------------------------------------ */

const SKETCHES: Record<string, string> = {
	sphere: `<circle cx="110" cy="80" r="60"/><ellipse cx="110" cy="80" rx="60" ry="17"/><ellipse cx="110" cy="80" rx="23" ry="60"/><line x1="22" y1="80" x2="198" y2="80"/><line x1="110" y1="8" x2="110" y2="152"/>`,
	bowl: `<ellipse cx="110" cy="44" rx="88" ry="21"/><path d="M22 44 Q52 126 110 152"/><path d="M198 44 Q168 126 110 152"/><line x1="110" y1="16" x2="110" y2="152"/><path d="M110 44 Q84 100 60 128" stroke-dasharray="5 5"/><path d="M110 44 Q140 98 162 126" stroke-dasharray="5 5"/>`,
	tetra: `<path d="M110 14 L28 122 L176 150 L186 96 Z"/><line x1="110" y1="14" x2="176" y2="150"/><line x1="28" y1="122" x2="186" y2="96"/><line x1="28" y1="122" x2="146" y2="124" stroke-dasharray="5 5"/><line x1="110" y1="14" x2="122" y2="124" stroke-dasharray="5 5"/>`,
	axes: `<line x1="16" y1="140" x2="204" y2="140"/><line x1="34" y1="154" x2="34" y2="16"/><path d="M36 140 Q70 30 124 40 Q168 48 186 140"/><line x1="80" y1="66" x2="80" y2="140" stroke-dasharray="4 5"/><line x1="124" y1="40" x2="124" y2="140" stroke-dasharray="4 5"/>`,
	circletan: `<circle cx="110" cy="84" r="54"/><line x1="26" y1="84" x2="196" y2="84"/><line x1="110" y1="12" x2="110" y2="158"/><line x1="110" y1="84" x2="148" y2="46"/><line x1="126" y1="28" x2="170" y2="72"/><path d="M132 84 A22 22 0 0 1 126 71"/>`,
	wave: `<line x1="14" y1="84" x2="206" y2="84"/><line x1="24" y1="150" x2="24" y2="18"/><path d="M24 84 Q44 30 64 84 T104 84 T144 84 T184 84"/>`,
	vectors: `<line x1="34" y1="140" x2="192" y2="140"/><line x1="34" y1="140" x2="34" y2="18"/><line x1="34" y1="140" x2="86" y2="102"/><line x1="34" y1="140" x2="150" y2="44"/><line x1="150" y1="44" x2="150" y2="140" stroke-dasharray="4 5"/><line x1="150" y1="44" x2="86" y2="102" stroke-dasharray="4 5"/><line x1="86" y1="102" x2="34" y2="102" stroke-dasharray="4 5"/>`,
};

interface Sketch {
	kind: keyof typeof SKETCHES;
	x: number;
	y: number;
	w: number;
	h: number;
	rotate: number;
	color: "ink" | "blue";
	alpha: number;
}

const SKETCH_SPOTS: Sketch[] = [
	{ kind: "sphere", x: 496, y: 18, w: 208, h: 152, rotate: -3, color: "ink", alpha: 0.2 },
	{ kind: "bowl", x: 74, y: 386, w: 196, h: 152, rotate: 2, color: "ink", alpha: 0.18 },
	{ kind: "tetra", x: 1004, y: 378, w: 186, h: 158, rotate: -4, color: "ink", alpha: 0.2 },
	{ kind: "axes", x: 372, y: 438, w: 190, h: 156, rotate: -2, color: "blue", alpha: 0.22 },
	{ kind: "circletan", x: 578, y: 408, w: 140, h: 140, rotate: 3, color: "blue", alpha: 0.18 },
	{ kind: "wave", x: 236, y: 22, w: 160, h: 114, rotate: 2, color: "blue", alpha: 0.22 },
	{ kind: "vectors", x: 196, y: 122, w: 172, h: 156, rotate: 3, color: "ink", alpha: 0.17 },
];

function svgUri(svg: string): string {
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, " ").trim())}`;
}

function sketchHtml(): string {
	return SKETCH_SPOTS.map((s) => {
		const body = svgUri(
			`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 176" fill="none" stroke="${SCRIBBLE_COLORS[s.color](s.alpha)}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${SKETCHES[s.kind]}</svg>`,
		);
		return `<img src="${body}" style="position:absolute;left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px;transform:rotate(${s.rotate}deg);" />`;
	}).join("");
}

function cardHtml(card: OgCard): string {
	const size = titleSize(card.title);
	const line = card.line ? truncate(card.line, 150) : "";
	const url = card.url || "sahil.fyi";

	return `<div style="display:flex;position:relative;width:1200px;height:630px;background:#f3f4f6;overflow:hidden;font-family:'Barlow';">
	${sketchHtml()}
	${wallHtml()}

	<!-- soft paper wash on the left so the copy reads over the faded board -->
	<div style="position:absolute;left:0;top:0;width:1200px;height:630px;background-image:linear-gradient(90deg, rgba(243,244,246,0.9) 0%, rgba(243,244,246,0.82) 30%, rgba(243,244,246,0.56) 50%, rgba(243,244,246,0.2) 72%, rgba(243,244,246,0) 94%);"></div>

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
