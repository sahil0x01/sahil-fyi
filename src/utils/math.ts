/**
 * Detects whether Portable Text blocks contain inline ($...$) or display ($$...$$) LaTeX math.
 * Used to avoid loading render-blocking KaTeX CSS on pages without math.
 */
export function hasMathInPortableText(content: unknown): boolean {
	if (!Array.isArray(content)) return false;
	for (const block of content) {
		if (!block || typeof block !== "object") continue;
		const b = block as unknown as Record<string, unknown>;
		if (b._type === "block" && Array.isArray(b.children)) {
			for (const child of b.children) {
				if (
					child &&
					typeof child === "object" &&
					typeof (child as unknown as Record<string, unknown>).text === "string" &&
					((child as unknown as Record<string, unknown>).text as string).includes("$")
				) {
					return true;
				}
			}
		}
	}
	return false;
}
