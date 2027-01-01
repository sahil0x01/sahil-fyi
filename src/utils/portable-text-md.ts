/**
 * Lightweight Portable Text -> clean Markdown serializer for AEO endpoints
 * (/notes/[slug].md and /llms-full.txt).
 */

export function portableTextToPlainMarkdown(blocks: unknown[] | undefined | null): string {
	if (!Array.isArray(blocks) || blocks.length === 0) return "";
	const out: string[] = [];

	for (const raw of blocks) {
		if (!raw || typeof raw !== "object") continue;
		const b = raw as unknown as Record<string, unknown>;

		if (b._type === "code" && typeof b.code === "string") {
			const lang = typeof b.language === "string" ? b.language : "";
			out.push(`\`\`\`${lang}\n${b.code}\n\`\`\``);
			continue;
		}

		if (b._type === "block" && Array.isArray(b.children)) {
			const markDefs = new Map<string, Record<string, unknown>>();
			if (Array.isArray(b.markDefs)) {
				for (const md of b.markDefs) {
					if (md && typeof md === "object" && typeof (md as unknown as Record<string, unknown>)._key === "string") {
						markDefs.set((md as unknown as Record<string, unknown>)._key as string, md as unknown as Record<string, unknown>);
					}
				}
			}

			const line = b.children
				.map((c) => {
					if (!c || typeof c !== "object") return "";
					const child = c as unknown as Record<string, unknown>;
					let text = typeof child.text === "string" ? child.text : "";
					const marks = Array.isArray(child.marks) ? (child.marks as string[]) : [];
					if (marks.includes("code")) text = `\`${text}\``;
					if (marks.includes("strong")) text = `**${text}**`;
					if (marks.includes("em")) text = `*${text}*`;
					for (const m of marks) {
						const def = markDefs.get(m);
						if (def && def._type === "link" && typeof def.href === "string") {
							text = `[${text}](${def.href})`;
						}
					}
					return text;
				})
				.join("");

			const style = typeof b.style === "string" ? b.style : "normal";
			if (style === "h1") out.push(`# ${line}`);
			else if (style === "h2") out.push(`## ${line}`);
			else if (style === "h3") out.push(`### ${line}`);
			else if (style === "h4") out.push(`#### ${line}`);
			else if (style === "blockquote") out.push(`> ${line}`);
			else if (b.listItem === "bullet") out.push(`- ${line}`);
			else if (b.listItem === "number") out.push(`1. ${line}`);
			else if (line.trim()) out.push(line);
		}
	}

	return out.join("\n\n");
}
