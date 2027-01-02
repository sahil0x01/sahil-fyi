// Hand-written math in SVG: lays out a small TeX-ish subset using glyph
// outlines from the Kalam handwriting font (OFL), plus a few stroke-drawn
// symbols (arrow, nabla). Output is plain paths in local coords, baseline y=0,
// so no font needs to be present wherever the SVG is rendered.
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";

const fontPath = fileURLToPath(new URL("./Kalam-Regular.ttf", import.meta.url));
const font = opentype.loadSync(fontPath);

function noise(i) {
	const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return v - Math.floor(v);
}
let wob = 1;
function f(n) {
	return Math.round(n * 10) / 10;
}
/** Wobbly chalk stroke between two points. */
function wstroke(x1, y1, x2, y2, width, color, bow = 0.05) {
	const i = wob++;
	const dx = x2 - x1;
	const dy = y2 - y1;
	const len = Math.hypot(dx, dy) || 1;
	const nx = -dy / len;
	const ny = dx / len;
	const b = (noise(i) - 0.5) * len * bow;
	const mx = (x1 + x2) / 2 + nx * b;
	const my = (y1 + y2) / 2 + ny * b;
	return `<path d="M${f(x1)} ${f(y1)} Q${f(mx)} ${f(my)} ${f(x2)} ${f(y2)}" fill="none" stroke="${color}" stroke-width="${f(width)}" stroke-linecap="round"/>`;
}

function textAtom(text, size) {
	if (!text) return { w: 0, asc: 0, desc: 0, emit: () => "" };
	for (const ch of text) {
		if (!font.charToGlyphIndex(ch)) {
			throw new Error("Kalam lacks glyph: " + ch + " (U+" + ch.codePointAt(0).toString(16) + ")");
		}
	}
	const p = font.getPath(text, 0, 0, size);
	const bb = p.getBoundingBox();
	return {
		w: font.getAdvanceWidth(text, size),
		asc: Math.max(0, -bb.y1),
		desc: Math.max(0, bb.y2),
		emit: () => `<path d="${p.toPathData(1)}"/>`,
	};
}

function hbox(items, gap = 0) {
	let x = 0;
	let asc = 0;
	let desc = 0;
	const parts = [];
	for (const it of items) {
		parts.push(`<g transform="translate(${f(x)} 0)">${it.emit()}</g>`);
		x += it.w + gap;
		asc = Math.max(asc, it.asc);
		desc = Math.max(desc, it.desc);
	}
	return { w: Math.max(0, x - gap), asc, desc, emit: () => parts.join("") };
}

function scriptBox(base, sup, sub, fs, big) {
	const gap = 0.02 * fs;
	const sSup = sup ? sup.w : 0;
	const sSub = sub ? sub.w : 0;
	const supY = big ? -(base.asc - (sup ? sup.asc : 0)) - 0.06 * fs : -0.44 * fs;
	const subY = big ? base.desc - (sub ? sub.desc : 0) + 0.2 * fs : 0.2 * fs;
	const w = base.w + gap + Math.max(sSup, sSub);
	let asc = base.asc;
	let desc = base.desc;
	if (sup) asc = Math.max(asc, -supY + sup.asc);
	if (sub) desc = Math.max(desc, subY + sub.desc);
	let body = base.emit();
	if (sup) body += `<g transform="translate(${f(base.w + gap)} ${f(supY)})">${sup.emit()}</g>`;
	if (sub) body += `<g transform="translate(${f(base.w + gap)} ${f(subY)})">${sub.emit()}</g>`;
	return { w, asc, desc, emit: () => body };
}

function fracBox(num, den, fs, color) {
	const barY = -0.3 * fs;
	const pad = 0.14 * fs;
	const w = Math.max(num.w, den.w) + 2 * pad;
	const numX = (w - num.w) / 2;
	const denX = (w - den.w) / 2;
	const gapUp = 0.13 * fs;
	const gapDown = 0.14 * fs;
	const numBase = Math.min(barY - gapUp, barY - gapUp - num.desc * 0.5);
	const denBase = barY + gapDown + den.asc;
	const asc = num.asc - numBase;
	const desc = denBase + den.desc;
	const bar = wstroke(0.03 * fs, barY, w - 0.03 * fs, barY - 0.02 * fs, 0.062 * fs, color, 0.03);
	const body =
		`<g transform="translate(${f(numX)} ${f(numBase)})">${num.emit()}</g>` +
		bar +
		`<g transform="translate(${f(denX)} ${f(denBase)})">${den.emit()}</g>`;
	return { w, asc, desc, emit: () => body };
}

function sqrtBox(content, fs, color) {
	const topY = -(content.asc + 0.16 * fs);
	const w = 0.56 * fs + content.w + 0.08 * fs;
	const xValley = 0.15 * fs;
	const xPeak = 0.5 * fs;
	const rad =
		wstroke(0, -0.28 * fs, xValley, 0, 0.058 * fs, color, 0.08) +
		wstroke(xValley, 0, xPeak, topY, 0.058 * fs, color, 0.02) +
		wstroke(xPeak, topY, w, topY, 0.058 * fs, color, 0.025);
	return {
		w,
		asc: -topY + 0.06 * fs,
		desc: content.desc,
		emit: () => rad + `<g transform="translate(${f(0.58 * fs)} 0)">${content.emit()}</g>`,
	};
}

/** Big operator glyph (integral, sum) centred on the math axis. */
function bigOp(ch, fs, color, scale) {
	const F = fs * scale;
	const p = font.getPath(ch, 0, 0, F);
	const bb = p.getBoundingBox();
	const cy = (bb.y1 + bb.y2) / 2;
	const baseline = -0.3 * fs - cy;
	const w = font.getAdvanceWidth(ch, F);
	const asc = -(baseline + bb.y1);
	const desc = baseline + bb.y2;
	const d = p.toPathData(1);
	return { w, asc, desc, isBig: true, emit: () => `<path d="${d}"/>` };
}

/** Hand-drawn arrow used in limits. */
function arrowBox(fs, color) {
	const w = 0.85 * fs;
	const y = -0.28 * fs;
	return {
		w,
		asc: 0.32 * fs,
		desc: 0.06 * fs,
		emit: () =>
			wstroke(0.02 * fs, y, w - 0.02 * fs, y, 0.055 * fs, color, 0.04) +
			wstroke(w - 0.24 * fs, y - 0.17 * fs, w - 0.02 * fs, y, 0.055 * fs, color, 0.03) +
			wstroke(w - 0.24 * fs, y + 0.17 * fs, w - 0.02 * fs, y, 0.055 * fs, color, 0.03),
	};
}

/** Hand-drawn nabla (inverted triangle), for gradients. */
function nablaBox(fs, color) {
	const w = 0.72 * fs;
	const top = -0.72 * fs;
	const tip = 0.02 * fs;
	return {
		w,
		asc: 0.74 * fs,
		desc: 0.04 * fs,
		emit: () =>
			wstroke(0.02 * fs, top, w * 0.5, tip, 0.055 * fs, color, 0.03) +
			wstroke(w * 0.5, tip, w - 0.02 * fs, top, 0.055 * fs, color, 0.03) +
			wstroke(0.02 * fs, top, w - 0.02 * fs, top, 0.055 * fs, color, 0.03),
	};
}

function parseGroup(str, start, fs, color) {
	const items = [];
	let i = start;
	const parseCommand = (cmd, size, col) => {
		switch (cmd) {
			case "\\frac": {
				const num = readArg(size, col);
				const den = readArg(size, col);
				return fracBox(num, den, size, col);
			}
			case "\\sqrt": {
				return sqrtBox(readArg(size, col), size, col);
			}
			case "\\int":
				return bigOp("∫", size, col, 1.72);
			case "\\sum":
				return bigOp("∑", size, col, 1.42);
			case "\\to":
				return arrowBox(size, col);
			case "\\nabla":
				return nablaBox(size, col);
			case "\\,":
				return { w: 0.16 * size, asc: 0, desc: 0, emit: () => "" };
			case "\\!":
				return { w: -0.06 * size, asc: 0, desc: 0, emit: () => "" };
			case "\\lim":
				return textAtom("lim", size);
			case "\\ln":
				return textAtom("ln", size);
			case "\\infty":
				return textAtom("∞", size * 1.05);
			case "\\partial":
				return textAtom("∂", size * 1.05);
			case "\\pi":
				return textAtom("π", size);
			case "\\cdot":
				return textAtom("·", size);
			case "\\le":
				return textAtom("≤", size);
			case "\\ge":
				return textAtom("≥", size);
			default:
				throw new Error("unknown command " + cmd);
		}
	};
	const readArg = (size, col) => {
		if (str[i] !== "{") {
			if (str[i] === "\\") {
				let j = i + 1;
				while (j < str.length && /[a-zA-Z]/.test(str[j])) j++;
				const cmd = str.slice(i, j);
				i = j;
				return parseCommand(cmd, size, col);
			}
			const ch = str[i++];
			return textAtom(ch, size);
		}
		let depth = 0;
		let j = i;
		for (; j < str.length; j++) {
			if (str[j] === "{") depth++;
			else if (str[j] === "}") {
				depth--;
				if (depth === 0) break;
			}
		}
		const inner = str.slice(i + 1, j);
		i = j + 1;
		return parseGroup(inner, 0, size, col).box;
	};

	let pending = "";
	const flush = () => {
		if (pending) {
			items.push(textAtom(pending, fs));
			pending = "";
		}
	};
	while (i < str.length) {
		const c = str[i];
		if (c === "^" || c === "_") {
			if (pending) {
				const fn = pending.match(/(sin|cos|tan|log|ln|lim|rank|Rank|Var|det|tr|exp|max|min)$/);
				let base;
				if (fn) {
					const rest = pending.slice(0, pending.length - fn[0].length);
					if (rest) items.push(textAtom(rest, fs));
					base = textAtom(fn[0], fs);
				} else {
					const rest = pending.slice(0, -1);
					if (rest) items.push(textAtom(rest, fs));
					base = textAtom(pending.slice(-1), fs);
				}
				pending = "";
				items.push(base);
			}
			i++;
			const scriptSize = fs * (c === "^" ? 0.6 : 0.58);
			const script = readArg(scriptSize, color);
			const prev = items.pop() || { w: 0, asc: 0, desc: 0, emit: () => "" };
			const raw = prev._raw || prev;
			const sup = c === "^" ? script : prev._sup || null;
			const sub = c === "_" ? script : prev._sub || null;
			const box = scriptBox(raw, sup, sub, fs, !!raw.isBig);
			box._raw = raw;
			box._sup = sup;
			box._sub = sub;
			items.push(box);
			continue;
		}
		if (c === "\\") {
			let j = i + 1;
			while (j < str.length && /[a-zA-Z]/.test(str[j])) j++;
			if (j === i + 1) j = i + 2;
			const cmd = str.slice(i, j);
			flush();
			i = j;
			items.push(parseCommand(cmd, fs, color));
			continue;
		}
		pending += c;
		i++;
	}
	flush();
	return { box: hbox(items), next: i };
}

export function math(expr, { size = 20, color = "#0b0d11" } = {}) {
	wob = 1;
	return parseGroup(expr, 0, size, color).box;
}

/** Standalone <svg> for the expression, sized in px. */
export function mathSvg(expr, { size = 20, color = "#0b0d11", pad = 2 } = {}) {
	const box = math(expr, { size, color });
	const w = Math.ceil(box.w + pad * 2);
	const h = Math.ceil(box.asc + box.desc + pad * 2);
	const svg =
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
		`<g transform="translate(${pad} ${f(pad + box.asc)})" fill="${color}" stroke="${color}">${box.emit()}</g>` +
		`</svg>`;
	return { w, h, svg, box };
}
