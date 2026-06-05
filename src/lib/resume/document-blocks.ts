import { canonicalSectionName } from "@/lib/resume/section-aliases";

export type ResumeBlockType =
	| "heading"
	| "paragraph"
	| "bullet"
	| "contactLine"
	| "jobHeading"
	| "educationLine"
	| "certificationLine"
	| "unknown";

export type ResumeBlock = {
	type: ResumeBlockType;
	line: string;
	lineNumber: number;
	sectionName?: string;
};

const dateRangePattern =
	/(?:\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+)?\b(?:19|20)\d{2}\b\s*(?:-|to|\u2013|\u2014)\s*(?:Present|Current|Currently|(?:\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+)?\b(?:19|20)\d{2}\b|\d{1,2}\/(?:19|20)\d{2})/i;
const titleWordPattern =
	/\b(analyst|engineer|manager|director|specialist|lead|developer|consultant|designer|associate|coordinator|architect|principal|intern|representative|executive|researcher|professor|teacher|scientist|administrator|owner|officer|marketer|sales|product|program|project)\b/i;

export function looksLikeDateRange(line: string) {
	return dateRangePattern.test(line) || /\b\d{1,2}\/(?:19|20)\d{2}\s*(?:-|to|\u2013|\u2014)\s*(?:Present|Current|Currently|\d{1,2}\/(?:19|20)\d{2})\b/i.test(line);
}

export function looksLikeJobHeading(line: string) {
	const parts = line.split("|").map((part) => part.trim());
	if (parts.length >= 3 && looksLikeDateRange(line)) {
		return true;
	}
	if (looksLikeDateRange(line) && titleWordPattern.test(line) && line.length < 180) {
		return true;
	}
	return false;
}

export function looksLikeEducationLine(line: string) {
	return /\b(Bachelor|Master|MBA|PhD|Associate|Diploma|Certificate|BA|BS|BSc|MA|MS|MSc|University|College|Institute|School|Academy)\b/i.test(line);
}

export function looksLikeCertificationLine(line: string) {
	return line.length < 250 && /\b(Certified|Certification|Certificate|License|Licensed|AWS|Azure|Google Cloud|PMP|CISSP|CompTIA|Kubernetes|Scrum|CPA|CFA|SHRM)\b/i.test(line);
}

export function classifyResumeBlocks(lines: string[]): ResumeBlock[] {
	return lines.map((line, lineNumber) => {
		const sectionName = canonicalSectionName(line);
		if (sectionName) {
			return { type: "heading", line, lineNumber, sectionName };
		}
		if (/^- /.test(line)) {
			return { type: "bullet", line, lineNumber };
		}
		if (lineNumber <= 12 && /@|https?:|linkedin|github|\+?\d[\d .()/-]{8,}\d|\|/.test(line)) {
			return { type: "contactLine", line, lineNumber };
		}
		if (looksLikeJobHeading(line)) {
			return { type: "jobHeading", line, lineNumber };
		}
		if (looksLikeEducationLine(line)) {
			return { type: "educationLine", line, lineNumber };
		}
		if (looksLikeCertificationLine(line)) {
			return { type: "certificationLine", line, lineNumber };
		}
		if (line.length > 20) {
			return { type: "paragraph", line, lineNumber };
		}
		return { type: "unknown", line, lineNumber };
	});
}
