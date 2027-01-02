// Regenerates src/og/blackboard.ts: the faded math wall behind OG cards.
// Needs mathjax-full:  npm i mathjax-full@3.2.2  (in this folder or a parent),
// then: node scripts/og-blackboard/build.mjs
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { mathjax } from "mathjax-full/js/mathjax.js";
import { TeX } from "mathjax-full/js/input/tex.js";
import { SVG } from "mathjax-full/js/output/svg.js";
import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js";
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js";
import { AllPackages } from "mathjax-full/js/input/tex/AllPackages.js";

/* ------------------------------------------------------------------ */
/* 1. TeX -> MathJax SVG                                              */
/* ------------------------------------------------------------------ */

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const tex = new TeX({ packages: AllPackages });
const svgOut = new SVG({ fontCache: "none" });
const doc = mathjax.document("", { InputJax: tex, OutputJax: svgOut });

const TEX = [
	String.raw`\sin x = \frac{\sin 0}{1}\cos x`,
	String.raw`\lim_{x \to 0} \frac{1 - \cos x}{x}`,
	String.raw`\lim_{x \to 1} \frac{1 - x^3}{x^2 - 1}`,
	String.raw`\lim_{x \to \infty} \sqrt{n}\left(\sqrt{n + 2} - \sqrt{n}\right)`,
	String.raw`(\ln x)' = \frac{1}{x}`,
	String.raw`(\sqrt{x})' = \frac{1}{2\sqrt{x}}`,
	String.raw`\int x^n\,dx = \frac{x^{n+1}}{n+1} + C`,
	String.raw`\int e^t\,dt = e^t + C`,
	String.raw`\int \frac{dt}{\cos^2 t} = \tan t + C`,
	String.raw`\int \frac{\ln x}{x}\,dx = \frac{1}{2}\ln^2 x + C`,
	String.raw`\frac{d}{dt} e^{-t^2} = -2t\,e^{-t^2}`,
	String.raw`\int_0^{\infty} e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}`,
	String.raw`\sum_{k=1}^{\infty} \frac{1}{k^2} = \frac{\pi^2}{6}`,
	String.raw`e^{i\pi} + 1 = 0`,
	String.raw`\frac{\partial^2 u}{\partial t^2} = c^2 \nabla^2 u`,
	String.raw`\frac{d}{dx}\left(\frac{1 - x^3}{x^2 - 1}\right) = \frac{-3x^2}{2x}`,
	String.raw`\frac{x^2 - 5x + 6}{x^2} = 1 - \frac{5}{x} + \frac{6}{x^2}`,
	String.raw`\frac{4x + 10}{x^2 + 1}`,
	String.raw`\frac{\sqrt{1 - t^2}}{x^2}`,
	String.raw`\frac{1}{2}t^2 + C = \frac{1}{2}\ln^2 x + C`,
	String.raw`dt = \frac{dx}{x};\quad t = \ln x`,
	String.raw`\int \frac{dt}{2\sqrt{t}} = \sqrt{t} + C`,
	String.raw`f(x) = \sum_{n=0}^{\infty} a_n (x - x_0)^n`,
	String.raw`\operatorname{softmax}\left(\frac{QK^T}{\sqrt{d_k}}\right)V`,
	String.raw`\alpha_{ij} = \frac{e^{s_{ij}}}{\sum_j e^{s_{ij}}}`,
	String.raw`KV = 2 \cdot L \cdot H_{kv} \cdot d_{head} \cdot T \cdot b`,
	String.raw`2 \cdot 32 \cdot 8 \cdot 128 \cdot 4096 \cdot 2\,\text{B}`,
	String.raw`H(X) = -\sum p(x) \log_2 p(x)`,
	String.raw`KL(p \,\|\, q) = \sum p \log \frac{p}{q}`,
	String.raw`P(A \mid B) = \frac{P(B \mid A)\,P(A)}{P(B)}`,
	String.raw`\sigma(z) = \frac{1}{1 + e^{-z}}`,
	String.raw`\frac{dL}{dw} = \frac{dL}{dy} \cdot \frac{dy}{dw}`,
	String.raw`\Delta w = -\eta \nabla L`,
	String.raw`\|x\|_2 = \sqrt{\sum x_i^2}`,
	String.raw`\cos \theta = \frac{u \cdot v}{\|u\|\,\|v\|}`,
	String.raw`\det(A - \lambda I) = 0`,
	String.raw`\operatorname{tr}(AB) = \operatorname{tr}(BA)`,
	String.raw`\operatorname{rank}(AB) \le \min(\operatorname{rank} A, \operatorname{rank} B)`,
	String.raw`\operatorname{Var}(X) = E[X^2] - E[X]^2`,
	String.raw`\mathcal{L} = -\sum y \log \hat{y}`,
	String.raw`\hat{y} = \arg\max p`,
	String.raw`\mathrm{PPL} = e^{-\frac{1}{N}\sum \log p}`,
	String.raw`p = \operatorname{softmax}(z / T)`,
	String.raw`a^2 + b^2 = c^2`,
	String.raw`n! = n\cdot(n - 1)!`,
	String.raw`2^n \ge n^2`,
	String.raw`z = x^2 + y^2`,
	String.raw`x - y - 1 = 0`,
	String.raw`\frac{\alpha \cdot c}{c} = a`,
	String.raw`\log(ab) = \log a + \log b`,
	String.raw`\iint f(x, y)\,dA`,
	String.raw`\oint F \cdot dr = \iint \operatorname{curl} F \cdot dS`,
	String.raw`\theta = \arctan(y / x)`,
	String.raw`T = 4096,\ d = 128`,
	String.raw`\sqrt{1 - t^2}`,
	String.raw`\frac{1}{x}\,dx = d(\ln x)`,
	String.raw`t = \ln x`,
	String.raw`\frac{1}{x}`,
	String.raw`\sqrt{x}`,
	String.raw`\frac{x^n}{n!}`,
	String.raw`\int \frac{dx}{\sqrt{1 - t^2}}`,
	String.raw`\frac{1}{\sqrt{x}}`,
	String.raw`\lim_{h \to 0} \frac{f(x + h) - f(x)}{h}`,
];

function toSvg(source) {
	const node = doc.convert(source, { display: true, em: 16, ex: 8, containerWidth: 100000 });
	const html = adaptor.innerHTML(node);
	const m = html.match(/<svg[^>]*>([\s\S]*)<\/svg>/);
	if (!m) throw new Error("mathjax produced no svg: " + source);
	const open = m[0].slice(0, m[0].indexOf(">") + 1);
	const attr = (name) => {
		const a = open.match(new RegExp(`\\b${name}="([^"]+)"`));
		return a ? a[1] : "";
	};
	// width/height come out in ex; 1ex = 5px here (i.e. a 10px em), so the
	// caller picks a scale factor s to get the font size it wants (s = px/10).
	const w = parseFloat(attr("width").replace("ex", "")) * 5;
	const h = parseFloat(attr("height").replace("ex", "")) * 5;
	let inner = m[1].replace(/\s(?:class|data-[a-z0-9-]+)="[^"]*"/g, "");
	return { w: Math.round(w * 100) / 100, h: Math.round(h * 100) / 100, vb: attr("viewBox"), inner };
}

const formulas = TEX.map((t) => ({ tex: t, ...toSvg(t) }));
console.log("formulas:", formulas.length);

const INK = "#0b0d11";
const BLUE = "#2433f0";

/* ------------------------------------------------------------------ */
/* 2. Deterministic scatter over the whole 1200x630 card               */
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

const rand = mulberry32(0x5a4207);
const W = 1200;
const H = 630;

const pool = [...formulas];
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
const rows = 7;
const cellW = W / cols;
const cellH = H / rows;
const scales = [0.8, 0.95, 1.1, 1.25, 1.45, 1.65, 1.9];
const parts = [];

for (let r = 0; r < rows; r++) {
	for (let c = 0; c < cols; c++) {
		const count = rand() > 0.5 ? 2 : 1;
		for (let k = 0; k < count; k++) {
			const f = nextFormula();
			const s = scales[Math.floor(rand() * scales.length)] * (rand() > 0.88 ? 1.2 : 1);
			const isBlue = rand() > 0.7;
			const color = isBlue ? BLUE : INK;
			const alpha = isBlue ? 0.15 + rand() * 0.12 : 0.14 + rand() * 0.14;
			const rotate = Math.round((rand() * 12 - 6) * 10) / 10;
			const fw = f.w * s;
			const fh = f.h * s;
			// Keep the big sketches and the loud accents readable: nudge scribbles
			// out of their way, retrying a few spots in the cell before giving up.
			const blocked = (x, y) => {
				const cx = x + fw / 2;
				const cy = y + fh / 2;
				const inSphere = ((cx - 752) / 152) ** 2 + ((cy - 138) / 120) ** 2 < 1;
				const hitsRect = (rx, ry, rw, rh) => x < rx + rw && x + fw > rx && y < ry + rh && y + fh > ry;
				return inSphere || hitsRect(826, 122, 200, 84) || hitsRect(732, 504, 384, 68);
			};
			let x = 0;
			let y = 0;
			let ok = false;
			for (let attempt = 0; attempt < 5; attempt++) {
				x = c * cellW + rand() * cellW * 0.5 - 12;
				y = r * cellH + rand() * cellH * 0.5 - 8 + k * 22;
				if (!blocked(x, y)) {
					ok = true;
					break;
				}
			}
			if (!ok) continue;
			parts.push(
				`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rotate} ${(fw / 2).toFixed(1)} ${(fh / 2).toFixed(1)})">` +
					`<svg x="0" y="0" width="${fw.toFixed(2)}" height="${fh.toFixed(2)}" viewBox="${f.vb}" overflow="visible">` +
					`<g fill-opacity="${alpha.toFixed(2)}">${f.inner.replace(/currentColor/g, color)}</g>` +
					`</svg></g>`,
			);
		}
	}
}

/* ------------------------------------------------------------------ */
/* 3. Chalk sketches, hand-wobbled                                     */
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
	const bow = (noise(i) - 0.5) * len * 0.045;
	const mx = (x1 + x2) / 2 + nx * bow;
	const my = (y1 + y2) / 2 + ny * bow;
	return `<path d="M${x1} ${y1} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2} ${y2}"/>`;
}
function wpoly(pts, close = false) {
	let out = "";
	const n = close ? pts.length : pts.length - 1;
	for (let i = 0; i < n; i++) {
		const a = pts[i];
		const b = pts[(i + 1) % pts.length];
		out += wl(a[0], a[1], b[0], b[1]);
	}
	return out;
}
function wellipse(cx, cy, rx, ry, dash = false) {
	return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${dash ? ' stroke-dasharray="5 6"' : ""}/>`;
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
		case "tetra": {
			const A = [110, 14];
			const B = [26, 122];
			const C = [186, 102];
			const D = [104, 156];
			let s = wpoly([A, B, C]) + wpoly([A, D]) + wl(C[0], C[1], D[0], D[1]);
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
			// point at -52 degrees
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
	["sphere", 598, 8, 1.4, -4, INK, 0.36],
	["vectors", 236, 8, 0.95, 2, INK, 0.3],
	["wave", 1012, 2, 0.82, 2, BLUE, 0.32],
	["bowl", 44, 350, 1.34, 2, INK, 0.32],
	["axes", 366, 412, 0.98, -2, BLUE, 0.34],
	["circletan", 474, 148, 0.8, 3, BLUE, 0.22],
	["tetra", 948, 292, 1.02, -3, INK, 0.36],
];

const sketchParts = SKETCHES.map(([kind, x, y, k, rot, color, alpha]) => {
	// stroke-width compensates for scale so lines land around 1.9px on the card
	const sw = (1.9 / k).toFixed(2);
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

/* ------------------------------------------------------------------ */
/* 4. Loud accents (HTML overlays, exported as standalone SVGs)        */
/* ------------------------------------------------------------------ */

function standalone(texSource, color, scale, rotate) {
	const f = toSvg(texSource);
	const w = Math.round(f.w * scale * 100) / 100;
	const h = Math.round(f.h * scale * 100) / 100;
	const svg =
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${f.vb}">` +
		f.inner.replace(/currentColor/g, color) +
		`</svg>`;
	return { w, h, svg, rotate };
}

const softmax = standalone(String.raw`\operatorname{softmax}\!\left(\frac{QK^T}{\sqrt{d_k}}\right)\!V`, INK, 1.72, -3);
const kv = standalone(String.raw`KV = 2 \cdot L \cdot H_{kv} \cdot d_{head} \cdot T \cdot b`, BLUE, 1.42, -2);

/* ------------------------------------------------------------------ */
/* 5. Emit src/og/blackboard.ts                                        */
/* ------------------------------------------------------------------ */

const ts = `// Generated by scripts/og-blackboard/build.mjs (MathJax tex-svg). Do not edit by hand.
// The blackboard backdrop for OG cards: one 1200x630 SVG of scattered TeX
// formulas and chalk sketches, gzipped and base64'd to keep the worker lean.

export const WALL_SVG_GZ_B64 = ${JSON.stringify(wallGz.toString("base64"))};

export const SOFTMAX_ACCENT = ${JSON.stringify(softmax)};

export const KV_ACCENT = ${JSON.stringify(kv)};
`;
writeFileSync(new URL("../../src/og/blackboard.ts", import.meta.url), ts);
console.log("blackboard.ts bytes:", ts.length);
