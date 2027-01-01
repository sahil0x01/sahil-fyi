import type { PortableTextBlock } from "emdash";

export interface SeriesPostLike {
	id: string;
	data: {
		id: string;
		title: string;
		excerpt?: string | null;
		publishedAt?: Date | null;
		createdAt?: Date;
		content?: PortableTextBlock[];
		series_order?: number;
	};
}

/**
 * Orders posts inside a series: explicit `series_order` ascending first,
 * falling back to chronological (`publishedAt` ascending) so Part 1 -> Part N.
 */
export function sortSeriesPosts<T extends SeriesPostLike>(posts: T[]): T[] {
	return [...posts].sort((a, b) => {
		const orderA =
			typeof a.data.series_order === "number" ? a.data.series_order : null;
		const orderB =
			typeof b.data.series_order === "number" ? b.data.series_order : null;

		if (orderA !== null && orderB !== null && orderA !== orderB) {
			return orderA - orderB;
		}
		if (orderA !== null && orderB === null) return -1;
		if (orderA === null && orderB !== null) return 1;

		const timeA = (a.data.publishedAt ?? a.data.createdAt)?.getTime() ?? 0;
		const timeB = (b.data.publishedAt ?? b.data.createdAt)?.getTime() ?? 0;
		return timeA - timeB;
	});
}
