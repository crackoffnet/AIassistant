import { canonicalSectionName } from "@/lib/resume/section-aliases";

export type DetectedSection = {
	name: string;
	label: string;
	startLine: number;
	endLine: number;
	lineCount: number;
};

function isLikelyHeading(line: string) {
	const trimmed = line.trim();
	if (!trimmed || trimmed.length > 90 || /^- /.test(trimmed) || /[.!?]$/.test(trimmed)) {
		return false;
	}

	const words = trimmed.replace(/:$/, "").split(/\s+/);
	if (words.length > 7) {
		return false;
	}

	const upperish = /^[A-Z0-9 &/,+-]+:?$/.test(trimmed);
	const titleCase = words.every((word) => /^[A-Z0-9]/.test(word) || /^(and|or|of|the|in)$/i.test(word));
	return upperish || titleCase;
}

function cleanSectionLabel(line: string) {
	return line.replace(/:$/, "").replace(/^[#\s-]+/, "").trim();
}

function canonicalSection(line: string) {
	if (!isLikelyHeading(line)) {
		return null;
	}
	const name = canonicalSectionName(line);
	return name ? { name, label: cleanSectionLabel(line) } : null;
}

export function detectResumeSections(lines: string[]): DetectedSection[] {
	const headings = lines
		.map((line, index) => ({ index, section: canonicalSection(line) }))
		.filter((item): item is { index: number; section: { name: string; label: string } } => Boolean(item.section));

	return headings.map((heading, index) => {
		const next = headings[index + 1];
		const endLine = next ? next.index - 1 : lines.length - 1;
		return {
			name: heading.section.name,
			label: heading.section.label,
			startLine: heading.index,
			endLine,
			lineCount: Math.max(0, endLine - heading.index),
		};
	});
}

export function sectionLines(lines: string[], sections: DetectedSection[], name: string) {
	return sections
		.filter((item) => item.name === name)
		.flatMap((section) => lines.slice(section.startLine + 1, section.endLine + 1));
}
