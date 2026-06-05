type PdfTextItem = {
	str?: string;
	transform?: number[];
	width?: number;
};

type PositionedTextItem = {
	str: string;
	x: number;
	y: number;
	width: number;
};

function normalizeLine(line: string) {
	return line.replace(/[ \t]+/g, " ").trim();
}

function groupItemsIntoLines(items: PdfTextItem[], yTolerance = 3) {
	const positioned = items
		.map((item) => ({
			str: typeof item.str === "string" ? item.str : "",
			x: item.transform?.[4] ?? 0,
			y: item.transform?.[5] ?? 0,
			width: item.width ?? 0,
		}))
		.filter((item): item is PositionedTextItem => Boolean(item.str.trim()));

	const groups: Array<{ y: number; items: PositionedTextItem[] }> = [];

	for (const item of positioned) {
		const group = groups.find((candidate) => Math.abs(candidate.y - item.y) <= yTolerance);
		if (group) {
			group.items.push(item);
			group.y = (group.y * (group.items.length - 1) + item.y) / group.items.length;
		} else {
			groups.push({ y: item.y, items: [item] });
		}
	}

	return groups
		.sort((a, b) => b.y - a.y)
		.map((group) => {
			const sorted = group.items.sort((a, b) => a.x - b.x);
			const pieces: string[] = [];

			for (const item of sorted) {
				const previous = sorted[sorted.indexOf(item) - 1];
				const needsSpace = previous && item.x - (previous.x + previous.width) > 1.5;
				pieces.push(`${needsSpace ? " " : ""}${item.str}`);
			}

			return normalizeLine(pieces.join(""));
		})
		.filter(Boolean);
}

export async function parsePdfBuffer(buffer: Buffer): Promise<{
	text: string;
	lines: string[];
	pages: number;
	warnings: string[];
	extractionStats: {
		lineCount: number;
		nonEmptyLineCount: number;
		averageLinesPerPage: number;
	};
}> {
	const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
	const loadingTask = pdfjs.getDocument({
		data: new Uint8Array(buffer),
		disableWorker: true,
		useWorkerFetch: false,
		isEvalSupported: false,
	});

	const pdf = await loadingTask.promise;
	const pageTexts: string[] = [];
	const lines: string[] = [];
	const pages = pdf.numPages;

	try {
		for (let pageNumber = 1; pageNumber <= pages; pageNumber += 1) {
			const page = await pdf.getPage(pageNumber);
			const textContent = await page.getTextContent();
			const pageLines = groupItemsIntoLines(textContent.items as PdfTextItem[]);
			const text = pageLines.join("\n");

			pageTexts.push(text);
			lines.push(...pageLines);
			if (pageNumber < pages) {
				lines.push("");
			}
			if (typeof page.cleanup === "function") {
				page.cleanup();
			}
		}
	} finally {
		try {
			if (pdf && typeof pdf.destroy === "function") {
				await pdf.destroy();
			} else if (loadingTask && typeof loadingTask.destroy === "function") {
				await loadingTask.destroy();
			}
		} catch {
			// Ignore PDF.js cleanup failures; parsing has already completed.
		}
	}

	const text = pageTexts.join("\n\n").replace(/\n{4,}/g, "\n\n\n").trim();
	const warnings: string[] = [];

	if (!text) {
		warnings.push("No selectable PDF text found. This may be a scanned resume.");
	}
	if (text && lines.filter(Boolean).length <= pages * 3) {
		warnings.push("PDF text extraction produced very few logical lines. The PDF layout may be difficult to parse.");
	}

	return {
		text,
		lines,
		pages,
		warnings,
		extractionStats: {
			lineCount: lines.length,
			nonEmptyLineCount: lines.filter(Boolean).length,
			averageLinesPerPage: pages ? Math.round((lines.filter(Boolean).length / pages) * 10) / 10 : 0,
		},
	};
}
