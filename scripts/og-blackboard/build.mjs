// Regenerates src/og/blackboard.ts: the faded, hand-written math board behind
// every OG card. Equations are laid out by ./hwmath.mjs from glyph outlines of
// the Kalam handwriting font (OFL, ./Kalam-Regular.ttf) plus stroke-drawn
// symbols, so the result is pure paths (no fonts needed at render time).
//
// Needs opentype.js:  pnpm add -D opentype.js   then:  node scripts/og-blackboard/build.mjs
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { math, mathSvg } from "./hwmath.mjs";

const INK = "#0b0d11";
const BLUE = "#2433f0";

/* ------------------------------------------------------------------ */
/* 1. Hand-written formulas, the kind that pile up on a working board  */
/* ------------------------------------------------------------------ */

const FORMULAS = [
	// calculus
	"sin x = \\frac{sin 0}{1} cos x",
	"\\lim_{x \\to 0} \\frac{1 - cos x}{x}",
	"\\lim_{x \\to 1} \\frac{1 - x^{3}}{x^{2} - 1}",
	"\\lim_{x \\to \\infty} \\sqrt{n}(\\sqrt{n + 2} - \\sqrt{n})",
	"(ln x)' = \\frac{1}{x}",
	"(\\sqrt{x})' = \\frac{1}{2\\sqrt{x}}",
	"\\int x^{n} dx = \\frac{x^{n+1}}{n+1} + C",
	"\\int e^{t} dt = e^{t} + C",
	"\\int \\frac{dt}{cos^{2} t} = tan t + C",
	"\\int \\frac{ln x}{x} dx = \\frac{1}{2} ln^{2} x + C",
	"\\frac{d}{dt} e^{-t^{2}} = -2t e^{-t^{2}}",
	"\\int_{0}^{\\infty} e^{-x^{2}} dx = \\frac{\\sqrt{\\pi}}{2}",
	"\\sum_{k=1}^{\\infty} \\frac{1}{k^{2}} = \\frac{\\pi^{2}}{6}",
	"e^{i\\pi} + 1 = 0",
	"\\frac{\\partial^{2} u}{\\partial t^{2}} = c^{2} \\nabla^{2} u",
	"\\frac{d}{dx} \\frac{1 - x^{3}}{x^{2} - 1} = \\frac{-3x^{2}}{2x}",
	"\\frac{x^{2} - 5x + 6}{x^{2}} = 1 - \\frac{5}{x} + \\frac{6}{x^{2}}",
	"\\frac{4x + 10}{x^{2} + 1}",
	"\\frac{\\sqrt{1 - t^{2}}}{x^{2}}",
	"dt = \\frac{dx}{x} ;  t = ln x",
	"\\int \\frac{dt}{2\\sqrt{t}} = \\sqrt{t} + C",
	"f(x) = \\sum_{n=0}^{\\infty} a_{n}(x - x_{0})^{n}",
	"\\frac{1}{2} t^{2} + C",
	"\\frac{a · c}{c} = a",
	"\\int \\frac{dx}{\\sqrt{1 - t^{2}}}",
	"\\frac{d}{dx} sin x = cos x",
	"\\int tan x dx = - ln |cos x| + C",
	"sin^{2} x + cos^{2} x = 1",
	"\\frac{1}{x} dx = d(ln x)",
	"\\int \\int f(x, y) dA",
	// inference and systems
	"softmax(QK^{T}/\\sqrt{d_{k}}) V",
	"\\frac{QK^{T}}{\\sqrt{d_{k}}}",
	"KV = 2 · L · H · d · T · b",
	"2 · 32 · 8 · 128 · 4096 · 2 B",
	"H(X) = - \\sum p(x) log_{2} p(x)",
	"KL(p, q) = \\sum p log \\frac{p}{q}",
	"P(A|B) = \\frac{P(B|A) P(A)}{P(B)}",
	"S(z) = \\frac{1}{1 + e^{-z}}",
	"\\frac{dL}{dw} = \\frac{dL}{dy} · \\frac{dy}{dw}",
	"w = w - lr \\nabla L",
	"|x|_{2} = \\sqrt{\\sum x_{i}^{2}}",
	"cos t = \\frac{u · v}{|u| |v|}",
	"det(A - xI) = 0",
	"tr(AB) = tr(BA)",
	"rank(AB) ≤ min(rank A, rank B)",
	"Var(X) = E[X^{2}] - E[X]^{2}",
	"p = \\frac{e^{z}}{\\sum e^{z}}",
	"PPL = e^{-\\frac{1}{N} \\sum log p}",
	"T = 4096 , d = 128",
	// algebra odds and ends
	"a^{2} + b^{2} = c^{2}",
	"n! = n · (n - 1)!",
	"2^{n} ≥ n^{2}",
	"z = x^{2} + y^{2}",
	"x - y - 1 = 0",
	"log(ab) = log a + log b",
	"\\frac{1}{x}",
	"\\frac{1}{\\sqrt{x}}",
	"\\frac{x^{n}}{n!}",
	"\\frac{1 - cos x}{x}",
	"\\frac{a}{b} + \\frac{c}{d}",
	"\\sqrt{a^{2} + b^{2}}",
	"(x + y)^{2} = x^{2} + 2xy + y^{2}",
	"\\sqrt{1 - t^{2}}",
	"\\frac{x^{2}}{2}",
	"\\frac{d}{dx} \\sqrt{x}",
];

/* ------------------------------------------------------------------ */
/* 2. Loud accents, built first so the scatter can keep clear of them  */
/* ------------------------------------------------------------------ */

const softmax = mathSvg("softmax(QK^{T}/\\sqrt{d_{k}}) V", { size: 25, color: INK, pad: 2 });
const kv = mathSvg("KV = 2·L·H·d·T·b", { size: 22, color: BLUE, pad: 2 });

const SOFTMAX_ACCENT = { w: softmax.w, h: softmax.h, svg: softmax.svg, rotate: -3 };
const KV_ACCENT = { w: kv.w, h: kv.h, svg: kv.svg, rotate: -2 };

// Where the HTML overlays sit on the card (must match src/og/render.ts).
const PILL = { left: 838, top: 134, padX: 18, padY: 11 };
const RING = { left: 744, top: 514, padX: 16, padY: 9 };
const keepoutRects = [
	[PILL.left - 12, PILL.top - 12, SOFTMAX_ACCENT.w + PILL.padX * 2 + 24, SOFTMAX_ACCENT.h + PILL.padY * 2 + 24],
	[RING.left - 12, RING.top - 12, KV_ACCENT.w + RING.padX * 2 + 24, KV_ACCENT.h + RING.padY * 2 + 24],
];

/* ------------------------------------------------------------------ */
/* 3. Deterministic scatter across the whole 1200x630 card             */
/* ------------------------------------------------------------------ */

function mulberry32(seed) {
	let a = seed;
	return () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const rand = mulberry32(0x5a4311);
const W = 1200;
const H = 630;

const pool = [...FORMULAS];
function shufflePool() {
	for (let i = pool.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[pool[i], pool[j]] = [pool[j], pool[i]];
	}
}
shufflePool();
let pi = 0;
const nextFormula = () => {
	if (pi >= pool.length) {
		shufflePool();
		pi = 0;
	}
	return pool[pi++];
};

const cols = 11;
const rows = 8;
const cellW = W / cols;
const cellH = H / rows;
const sizes = [13, 14, 16, 18, 20, 22, 25, 28];
const parts = [];

function inSphere(cx, cy) {
	return ((cx - 756) / 156) ** 2 + ((cy - 136) / 122) ** 2 < 1;
}
function blocked(x, y, w, h) {
	const cx = x + w / 2;
	const cy = y + h / 2;
	if (inSphere(cx, cy)) return true;
	for (const [rx, ry, rw, rh] of keepoutRects) {
		if (x < rx + rw && x + w > rx && y < ry + rh && y + h > ry) return true;
	}
	return false;
}

for (let r = 0; r < rows; r++) {
	for (let c = 0; c < cols; c++) {
		const count = rand() > 0.52 ? 2 : 1;
		for (let k = 0; k < count; k++) {
			const expr = nextFormula();
			let size = sizes[Math.floor(rand() * sizes.length)];
			const isBlue = rand() > 0.68;
			const color = isBlue ? BLUE : INK;
			const alpha = 0.16 + rand() * 0.12;
			const rotate = Math.round((rand() * 12 - 6) * 10) / 10;
			let box = math(expr, { size, color });
			// keep any single scribble from sprawling across the whole board
			if (box.w > 250) {
				size = (size * 250) / box.w;
				box = math(expr, { size, color });
			}
			if (box.asc + box.desc > 92) {
				size = (size * 92) / (box.asc + box.desc);
				box = math(expr, { size, color });
			}
			const bw = box.w;
			const bh = box.asc + box.desc;
			let x = 0;
			let y = 0;
			let ok = false;
			for (let attempt = 0; attempt < 6; attempt++) {
				x = c * cellW + rand() * cellW * 0.5 - 14;
				y = r * cellH + rand() * cellH * 0.5 - 10 + k * 22;
				if (!blocked(x, y, bw, bh)) {
					ok = true;
					break;
				}
			}
			if (!ok) continue;
			const rcx = (bw / 2).toFixed(1);
			const rcy = (bh / 2).toFixed(1);
			parts.push(
				`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rotate} ${rcx} ${rcy})" opacity="${alpha.toFixed(2)}">` +
					`<g transform="translate(0 ${box.asc.toFixed(1)})" fill="${color}" stroke="${color}">${box.emit()}</g>` +
					`</g>`,
			);
		}
	}
}

/* ------------------------------------------------------------------ */
/* 4. Chalk sketches, hand-wobbled, spread over the whole board        */
/* ------------------------------------------------------------------ */

function noise(i) {
	const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return v - Math.floor(v);
}
let wobble = 1;
function wl(x1, y1, x2, y2) {
	const i = wobble++;
	const dx = x2 - x1;
	const dy = y2 - y1;
	const len = Math.hypot(dx, dy) || 1;
	const nx = -dy / len;
	const ny = dx / len;
	const bow = (noise(i) - 0.5) * len * 0.06;
	const mx = (x1 + x2) / 2 + nx * bow;
	const my = (y1 + y2) / 2 + ny * bow;
	return `<path d="M${x1} ${y1} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2} ${y2}"/>`;
}
function wpoly(pts) {
	let out = "";
	for (let i = 0; i < pts.length - 1; i++) out += wl(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
	return out;
}

function sketch(kind) {
	switch (kind) {
		case "sphere": {
			let s = `<circle cx="110" cy="88" r="62"/>`;
			s += `<ellipse cx="110" cy="88" rx="62" ry="18"/>`;
			s += `<ellipse cx="110" cy="88" rx="22" ry="62"/>`;
			s += `<ellipse cx="110" cy="88" rx="98" ry="26" transform="rotate(-19 110 88)"/>`;
			s += `<ellipse cx="110" cy="88" rx="94" ry="21" transform="rotate(15 110 88)"/>`;
			s += wl(8, 88, 212, 88);
			s += wl(110, 6, 110, 170);
			return s;
		}
		case "bowl": {
			let s = `<path d="M18 52 A92 22 0 0 1 202 52" stroke-dasharray="5 6"/>`;
			s += `<path d="M18 52 A92 22 0 0 0 202 52"/>`;
			s += `<path d="M18 52 Q50 128 110 158"/>`;
			s += `<path d="M202 52 Q170 128 110 158"/>`;
			s += wl(110, 12, 110, 164);
			s += `<path d="M110 52 Q76 84 76 126" stroke-dasharray="5 6"/>`;
			s += `<path d="M110 52 Q144 84 144 126" stroke-dasharray="5 6"/>`;
			return s;
		}
		case "cone": {
			let s = `<ellipse cx="110" cy="46" rx="80" ry="20"/>`;
			s += wl(30, 46, 110, 164);
			s += wl(190, 46, 110, 164);
			s += `<path d="M30 46 A80 20 0 0 0 190 46" stroke-dasharray="5 6"/>`;
			s += wl(110, 26, 110, 164);
			return s;
		}
		case "tetra": {
			const A = [110, 14];
			const B = [26, 122];
			const C = [186, 102];
			const D = [104, 156];
			let s = wpoly([A, B, C, A]);
			s += wl(A[0], A[1], D[0], D[1]);
			s += wl(C[0], C[1], D[0], D[1]);
			s += `<g stroke-dasharray="5 6">${wl(B[0], B[1], D[0], D[1])}${wl(A[0], A[1], 106, 126)}</g>`;
			return s;
		}
		case "axes": {
			let s = wl(8, 150, 212, 150);
			s += wl(40, 172, 40, 10);
			s += `<path d="M42 42 C 86 62, 112 118, 202 148"/>`;
			s += `<g stroke-dasharray="4 5">${wl(96, 84, 96, 150)}${wl(152, 130, 152, 150)}</g>`;
			return s;
		}
		case "circletan": {
			let s = `<circle cx="110" cy="92" r="62"/>`;
			s += wl(8, 92, 212, 92);
			s += wl(110, 8, 110, 176);
			s += wl(110, 92, 148, 43);
			s += wl(118, 20, 178, 67);
			s += `<path d="M132 92 A22 22 0 0 0 123.5 74.7"/>`;
			return s;
		}
		case "wave": {
			let s = wl(10, 92, 210, 92);
			s += wl(30, 172, 30, 12);
			s += `<path d="M30 92 Q55 34 80 92 T130 92 T180 92"/>`;
			s += `<path d="M30 92 Q55 150 80 92 T130 92 T180 92" stroke-dasharray="5 6"/>`;
			return s;
		}
		case "vectors": {
			const O = [36, 150];
			const T = [160, 42];
			const Y = [96, 112];
			let s = wl(12, 150, 208, 150);
			s += wl(36, 166, 36, 12);
			s += wl(O[0], O[1], Y[0], Y[1]);
			s += wl(O[0], O[1], T[0], T[1]);
			s += `<g stroke-dasharray="4 5">${wl(T[0], T[1], T[0], 150)}${wl(T[0], T[1], Y[0], Y[1])}${wl(Y[0], Y[1], O[0], 112)}</g>`;
			return s;
		}
	}
	return "";
}

// [kind, x, y, scale, rotate, color, alpha]
const SKETCHES = [
	["sphere", 600, 6, 1.42, -4, INK, 0.4],
	["vectors", 222, 4, 0.98, 2, INK, 0.32],
	["wave", 1010, 0, 0.85, 2, BLUE, 0.34],
	["bowl", 30, 344, 1.36, 2, INK, 0.36],
	["axes", 356, 410, 1.0, -2, BLUE, 0.36],
	["circletan", 468, 146, 0.82, 3, BLUE, 0.26],
	["tetra", 946, 290, 1.02, -3, INK, 0.4],
	["cone", 556, 470, 0.86, 2, INK, 0.34],
];

const sketchParts = SKETCHES.map(([kind, x, y, k, rot, color, alpha]) => {
	const sw = (2.0 / k).toFixed(2);
	return (
		`<g transform="translate(${x} ${y}) rotate(${rot} 110 88) scale(${k})" fill="none" stroke="${color}" stroke-opacity="${alpha}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">` +
		sketch(kind) +
		`</g>`
	);
});

const wallSvg =
	`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
	sketchParts.join("") +
	parts.join("") +
	`</svg>`;

const wallGz = gzipSync(Buffer.from(wallSvg, "utf8"));
console.log("wall svg bytes:", wallSvg.length, "gzip base64:", Math.ceil(wallGz.length / 3) * 4);
console.log("formula items:", parts.length);

const ts = `// Generated by scripts/og-blackboard/build.mjs (hand-written math via Kalam
// glyph outlines). Do not edit by hand.
// The blackboard backdrop for OG cards: one 1200x630 SVG of hand-written
// formulas and chalk sketches, gzipped and base64'd to keep the worker lean.

export const WALL_SVG_GZ_B64 = ${JSON.stringify(wallGz.toString("base64"))};

export const SOFTMAX_ACCENT = ${JSON.stringify(SOFTMAX_ACCENT)};

export const KV_ACCENT = ${JSON.stringify(KV_ACCENT)};
`;
writeFileSync(new URL("../../src/og/blackboard.ts", import.meta.url), ts);
console.log("blackboard.ts bytes:", ts.length);
