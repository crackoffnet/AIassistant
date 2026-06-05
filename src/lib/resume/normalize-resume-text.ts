const bulletRegex = /^[\u2022\u25e6\u25aa\u25ab\u2013\u2014*-]\s*/;

function cleanPdfWordBreaks(value: string) {
	return value.replace(/([A-Za-z])-\n([A-Za-z])/g, "$1$2");
}

function normalizeLine(line: string) {
	return line
		.replace(/[\u2022\u25e6\u25aa\u25ab]\s*/g, "- ")
		.replace(/^[\u2013\u2014]\s+/, "- ")
		.replace(/[ \t\f\v]+/g, " ")
		.trim()
		.replace(bulletRegex, "- ")
		.trim();
}

export function normalizeResumeText(rawText: string): {
	normalizedText: string;
	lines: string[];
} {
	const initial = cleanPdfWordBreaks(rawText).replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\u00a0/g, " ");

	const rawLines = initial.split("\n").map(normalizeLine).filter(Boolean);
	const counts = new Map<string, number>();
	for (const line of rawLines) {
		counts.set(line.toLowerCase(), (counts.get(line.toLowerCase()) ?? 0) + 1);
	}

	const lines: string[] = [];
	let previous = "";
	for (const line of rawLines) {
		const key = line.toLowerCase();
		const repeatedLikelyHeader = (counts.get(key) ?? 0) >= 3 && line.length < 80;
		if (!repeatedLikelyHeader && line !== previous) {
			lines.push(line);
			previous = line;
		}
	}

	return {
		normalizedText: lines.join("\n"),
		lines,
	};
}
