/**
 * Obsidian-style [[wiki-links]], [[glossary]] hover definitions, and backlinks.
 *
 * Works directly on EmDash Portable Text blocks at SSR time, zero client flash.
 */

export interface WikiNoteRef {
	slug: string;
	title: string;
	excerpt?: string | null;
	publishedAt?: Date | null;
	content?: unknown[];
}

export interface GlossaryEntry {
	slug: string;
	term: string;
	aliases?: string | null;
	definition: string;
	category?: string | null;
	content?: unknown[] | null;
}

export interface BacklinkItem {
	slug: string;
	title: string;
	excerpt?: string | null;
	snippet: string;
}

export function normalizeKey(str: string): string {
	return str.trim().toLowerCase().replace(/\s+/g, " ");
}

export function buildNoteIndex(notes: WikiNoteRef[]): Map<string, WikiNoteRef> {
	const map = new Map<string, WikiNoteRef>();
	for (const n of notes) {
		map.set(normalizeKey(n.slug), n);
		map.set(normalizeKey(n.title), n);
	}
	return map;
}

export function buildGlossaryIndex(entries: GlossaryEntry[]): Map<string, GlossaryEntry> {
	const map = new Map<string, GlossaryEntry>();
	for (const g of entries) {
		map.set(normalizeKey(g.slug), g);
		map.set(normalizeKey(g.term), g);
		if (g.aliases) {
			for (const alias of g.aliases.split(",")) {
				const key = normalizeKey(alias);
				if (key) map.set(key, g);
			}
		}
	}
	return map;
}

const WIKI_RE = /\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g;

/**
 * Walks Portable Text blocks and replaces `[[target]]` or `[[target|label]]`
 * inside normal text spans with `wikiLink` or `glossaryLink` mark definitions.
 */
export function transformWikiLinks(
	blocks: unknown[] | undefined | null,
	noteIndex: Map<string, WikiNoteRef>,
	glossaryIndex: Map<string, GlossaryEntry>,
): unknown[] {
	if (!Array.isArray(blocks) || blocks.length === 0) return [];

	return blocks.map((rawBlock) => {
		if (!rawBlock || typeof rawBlock !== "object") return rawBlock;
		const block = rawBlock as unknown as Record<string, unknown>;
		if (block._type !== "block" || !Array.isArray(block.children)) {
			return rawBlock;
		}

		const markDefs = Array.isArray(block.markDefs)
			? [...(block.markDefs as unknown as Record<string, unknown>[])]
			: [];
		const newChildren: unknown[] = [];
		let changed = false;
		let keySeq = 0;

		for (const rawChild of block.children) {
			if (!rawChild || typeof rawChild !== "object") {
				newChildren.push(rawChild);
				continue;
			}
			const child = rawChild as unknown as Record<string, unknown>;
			if (child._type !== "span" || typeof child.text !== "string") {
				newChildren.push(rawChild);
				continue;
			}

			// Skip inline code spans
			const existingMarks = Array.isArray(child.marks) ? (child.marks as string[]) : [];
			if (existingMarks.includes("code")) {
				newChildren.push(rawChild);
				continue;
			}

			const text = child.text;
			WIKI_RE.lastIndex = 0;
			let match = WIKI_RE.exec(text);
			if (!match) {
				newChildren.push(rawChild);
				continue;
			}

			changed = true;
			let lastIndex = 0;
			while (match) {
				if (match.index > lastIndex) {
					newChildren.push({
						...child,
						_key: `${child._key ?? "s"}-pre-${keySeq++}`,
						text: text.slice(lastIndex, match.index),
					});
				}

				const rawTarget = match[1].trim();
				const customLabel = match[2]?.trim();
				const key = normalizeKey(rawTarget);
				const markKey = `wl-${block._key ?? "b"}-${keySeq++}`;

				const matchedNote = noteIndex.get(key);
				const matchedGlossary = !matchedNote ? glossaryIndex.get(key) : undefined;

				if (matchedNote) {
					markDefs.push({
						_key: markKey,
						_type: "wikiLink",
						href: `/notes/${matchedNote.slug}`,
						title: matchedNote.title,
						missing: false,
					});
					newChildren.push({
						_type: "span",
						_key: `${markKey}-span`,
						text: customLabel || matchedNote.title,
						marks: [...existingMarks, markKey],
					});
				} else if (matchedGlossary) {
					markDefs.push({
						_key: markKey,
						_type: "glossaryLink",
						href: `/glossary/${matchedGlossary.slug}`,
						term: matchedGlossary.term,
						definition: matchedGlossary.definition,
					});
					newChildren.push({
						_type: "span",
						_key: `${markKey}-span`,
						text: customLabel || rawTarget,
						marks: [...existingMarks, markKey],
					});
				} else {
					markDefs.push({
						_key: markKey,
						_type: "wikiLink",
						href: "",
						title: rawTarget,
						missing: true,
					});
					newChildren.push({
						_type: "span",
						_key: `${markKey}-span`,
						text: customLabel || rawTarget,
						marks: [...existingMarks, markKey],
					});
				}

				lastIndex = match.index + match[0].length;
				match = WIKI_RE.exec(text);
			}

			if (lastIndex < text.length) {
				newChildren.push({
					...child,
					_key: `${child._key ?? "s"}-post-${keySeq++}`,
					text: text.slice(lastIndex),
				});
			}
		}

		if (!changed) return rawBlock;
		return {
			...block,
			markDefs,
			children: newChildren,
		};
	});
}

function extractParagraphTexts(blocks: unknown[] | undefined | null): string[] {
	if (!Array.isArray(blocks)) return [];
	const texts: string[] = [];
	for (const b of blocks) {
		if (!b || typeof b !== "object") continue;
		const block = b as unknown as Record<string, unknown>;
		if (block._type === "block" && Array.isArray(block.children)) {
			const line = block.children
				.map((c) =>
					c && typeof c === "object" && typeof (c as unknown as Record<string, unknown>).text === "string"
						? ((c as unknown as Record<string, unknown>).text as string)
						: "",
				)
				.join("");
			if (line.trim()) texts.push(line.trim());
		}
	}
	return texts;
}

function cleanSnippet(text: string): string {
	const cleaned = text.replace(WIKI_RE, (_m, target, label) => (label || target).trim());
	return cleaned.length > 160 ? `${cleaned.slice(0, 157).trimEnd()}…` : cleaned;
}

/**
 * Finds all notes that reference `targetSlug` or `targetTitle` via `[[...]]`
 * or standard `/notes/<slug>` links inside markDefs.
 */
export function computeBacklinks(
	targetSlug: string,
	targetTitle: string,
	allNotes: WikiNoteRef[],
): BacklinkItem[] {
	const slugKey = normalizeKey(targetSlug);
	const titleKey = normalizeKey(targetTitle);
	const results: BacklinkItem[] = [];

	for (const note of allNotes) {
		if (note.slug === targetSlug) continue;
		const paragraphs = extractParagraphTexts(note.content);
		let matchedSnippet: string | null = null;

		for (const p of paragraphs) {
			WIKI_RE.lastIndex = 0;
			let m = WIKI_RE.exec(p);
			while (m) {
				const k = normalizeKey(m[1]);
				if (k === slugKey || k === titleKey) {
					matchedSnippet = cleanSnippet(p);
					break;
				}
				m = WIKI_RE.exec(p);
			}
			if (matchedSnippet) break;
		}

		// Also detect standard Portable Text hyperlinks pointing to /notes/<targetSlug>
		if (!matchedSnippet && Array.isArray(note.content)) {
			for (const b of note.content) {
				if (!b || typeof b !== "object") continue;
				const markDefs = (b as unknown as Record<string, unknown>).markDefs;
				if (!Array.isArray(markDefs)) continue;
				const linksHere = markDefs.some((md) => {
					if (!md || typeof md !== "object") return false;
					const href = (md as unknown as Record<string, unknown>).href;
					return (
						typeof href === "string" &&
						(href === `/notes/${targetSlug}` ||
							href.endsWith(`/notes/${targetSlug}`))
					);
				});
				if (linksHere) {
					matchedSnippet = note.excerpt || paragraphs[0] || "";
					break;
				}
			}
		}

		if (matchedSnippet !== null) {
			results.push({
				slug: note.slug,
				title: note.title,
				excerpt: note.excerpt,
				snippet: matchedSnippet,
			});
		}
	}

	return results;
}

/**
 * Finds which notes reference each glossary term via `[[Term]]` or `[[alias]]`.
 */
export function computeGlossaryMentions(
	entries: GlossaryEntry[],
	allNotes: WikiNoteRef[],
): Map<string, { slug: string; title: string }[]> {
	const mentions = new Map<string, { slug: string; title: string }[]>();
	const keyToSlug = new Map<string, string>();

	for (const g of entries) {
		mentions.set(g.slug, []);
		keyToSlug.set(normalizeKey(g.slug), g.slug);
		keyToSlug.set(normalizeKey(g.term), g.slug);
		if (g.aliases) {
			for (const alias of g.aliases.split(",")) {
				const k = normalizeKey(alias);
				if (k) keyToSlug.set(k, g.slug);
			}
		}
	}

	for (const note of allNotes) {
		const seenForNote = new Set<string>();
		const paragraphs = extractParagraphTexts(note.content);
		for (const p of paragraphs) {
			WIKI_RE.lastIndex = 0;
			let m = WIKI_RE.exec(p);
			while (m) {
				const gSlug = keyToSlug.get(normalizeKey(m[1]));
				if (gSlug && !seenForNote.has(gSlug)) {
					seenForNote.add(gSlug);
					mentions.get(gSlug)?.push({ slug: note.slug, title: note.title });
				}
				m = WIKI_RE.exec(p);
			}
		}
	}

	return mentions;
}

export interface GraphNode {
	id: string;
	label: string;
	href: string;
	kind: "current" | "note" | "glossary";
}

export interface GraphEdge {
	source: string;
	target: string;
	direction: "in" | "out";
}

export interface LocalGraphData {
	nodes: GraphNode[];
	edges: GraphEdge[];
}

/**
 * Builds an Obsidian-style local graph for a note:
 * center = current note, connected to incoming backlinks, outgoing note links,
 * and referenced glossary terms.
 */
export function computeLocalGraph(
	currentSlug: string,
	currentTitle: string,
	currentContent: unknown[] | undefined | null,
	allNotes: WikiNoteRef[],
	glossaryEntries: GlossaryEntry[],
): LocalGraphData {
	const currentId = `note:${currentSlug}`;
	const nodeMap = new Map<string, GraphNode>();
	const edges: GraphEdge[] = [];
	const edgeSet = new Set<string>();

	nodeMap.set(currentId, {
		id: currentId,
		label: currentTitle,
		href: `/notes/${currentSlug}`,
		kind: "current",
	});

	const noteIndex = buildNoteIndex(allNotes);
	const glossaryIndex = buildGlossaryIndex(glossaryEntries);

	const addEdge = (source: string, target: string, direction: "in" | "out") => {
		const key = `${source}->${target}`;
		if (edgeSet.has(key)) return;
		edgeSet.add(key);
		edges.push({ source, target, direction });
	};

	// 1. Outgoing wiki-links and glossary links from current note
	for (const p of extractParagraphTexts(currentContent)) {
		WIKI_RE.lastIndex = 0;
		let m = WIKI_RE.exec(p);
		while (m) {
			const key = normalizeKey(m[1]);
			const targetNote = noteIndex.get(key);
			const targetGloss = !targetNote ? glossaryIndex.get(key) : undefined;
			if (targetNote && targetNote.slug !== currentSlug) {
				const id = `note:${targetNote.slug}`;
				if (!nodeMap.has(id)) {
					nodeMap.set(id, {
						id,
						label: targetNote.title,
						href: `/notes/${targetNote.slug}`,
						kind: "note",
					});
				}
				addEdge(currentId, id, "out");
			} else if (targetGloss) {
				const id = `glossary:${targetGloss.slug}`;
				if (!nodeMap.has(id)) {
					nodeMap.set(id, {
						id,
						label: targetGloss.term,
						href: `/glossary/${targetGloss.slug}`,
						kind: "glossary",
					});
				}
				addEdge(currentId, id, "out");
			}
			m = WIKI_RE.exec(p);
		}
	}

	// 2. Incoming backlinks from other notes
	const backlinks = computeBacklinks(currentSlug, currentTitle, allNotes);
	for (const bl of backlinks) {
		const id = `note:${bl.slug}`;
		if (!nodeMap.has(id)) {
			nodeMap.set(id, {
				id,
				label: bl.title,
				href: `/notes/${bl.slug}`,
				kind: "note",
			});
		}
		addEdge(id, currentId, "in");
	}

	return {
		nodes: [...nodeMap.values()],
		edges,
	};
}

export interface CorpusNode {
	id: string;
	label: string;
	href: string;
	kind: "note" | "term";
}

export interface CorpusEdge {
	source: string;
	target: string;
}

export interface CorpusGraph {
	nodes: CorpusNode[];
	edges: CorpusEdge[];
}

/**
 * Whole-notebook graph: notes linked to the notes and glossary terms they
 * mention via [[wiki-links]]. Used by the map on the home page.
 */
export function computeCorpusGraph(
	notes: WikiNoteRef[],
	glossaryEntries: GlossaryEntry[],
): CorpusGraph {
	const nodeMap = new Map<string, CorpusNode>();
	const edges: CorpusEdge[] = [];
	const edgeSet = new Set<string>();

	const noteIndex = buildNoteIndex(notes);
	const glossaryIndex = buildGlossaryIndex(glossaryEntries);

	for (const n of notes) {
		nodeMap.set(`note:${n.slug}`, {
			id: `note:${n.slug}`,
			label: n.title,
			href: `/notes/${n.slug}`,
			kind: "note",
		});
	}
	for (const g of glossaryEntries) {
		nodeMap.set(`term:${g.slug}`, {
			id: `term:${g.slug}`,
			label: g.term,
			href: `/glossary/${g.slug}`,
			kind: "term",
		});
	}

	const addEdge = (source: string, target: string) => {
		if (source === target) return;
		const key = source < target ? `${source}->${target}` : `${target}->${source}`;
		if (edgeSet.has(key)) return;
		edgeSet.add(key);
		edges.push({ source, target });
	};

	for (const n of notes) {
		for (const p of extractParagraphTexts(n.content)) {
			WIKI_RE.lastIndex = 0;
			let m = WIKI_RE.exec(p);
			while (m) {
				const key = normalizeKey(m[1]);
				const targetNote = noteIndex.get(key);
				const targetGloss = !targetNote ? glossaryIndex.get(key) : undefined;
				if (targetNote && targetNote.slug !== n.slug) {
					addEdge(`note:${n.slug}`, `note:${targetNote.slug}`);
				} else if (targetGloss) {
					addEdge(`note:${n.slug}`, `term:${targetGloss.slug}`);
				}
				m = WIKI_RE.exec(p);
			}
		}
	}

	return { nodes: [...nodeMap.values()], edges };
}
