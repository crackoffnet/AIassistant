import { createHash } from "node:crypto";

import { detectResumeSections, sectionLines, type DetectedSection } from "@/lib/resume/detect-sections";
import { classifyResumeBlocks, looksLikeDateRange, looksLikeJobHeading } from "@/lib/resume/document-blocks";
import { normalizeResumeText } from "@/lib/resume/normalize-resume-text";
import { skillDictionary } from "@/lib/resume/skill-dictionary";
import { validateCandidateProfile, type ProfileValidationResult } from "@/lib/resume/validate-profile";

export type CandidateProfile = {
	profileReviewStatus?: "extracted" | "reviewed" | "edited";
	contact: {
		name?: string;
		email?: string;
		phone?: string;
		location?: string;
		linkedin?: string;
		github?: string;
		website?: string;
	};
	summary?: string;
	skills: string[];
	skillSignals?: Array<{
		name: string;
		source: "skills_section" | "experience" | "summary" | "full_text_dictionary";
		confidence: "high" | "medium" | "low";
		occurrences: number;
	}>;
	impactHighlights: string[];
	experience: Array<{
		title?: string;
		company?: string;
		location?: string;
		startDate?: string;
		endDate?: string;
		bullets: string[];
	}>;
	education: Array<{
		school?: string;
		degree?: string;
		field?: string;
		year?: string;
	}>;
	certifications: string[];
	languages: string[];
	projects?: Array<{
		name?: string;
		description?: string;
		bullets: string[];
	}>;
	links: string[];
	extraction: {
		detectedSections: DetectedSection[];
		warnings: string[];
		confidence: number;
		confidenceLabel?: string;
		validation?: ProfileValidationResult;
		stats: {
			lineCount: number;
			skillsCount: number;
			experienceCount: number;
			experienceBulletCount: number;
			impactHighlightsCount: number;
			educationCount: number;
			certificationCount: number;
			languageCount: number;
			linkCount: number;
		};
	};
	rawTextHash: string;
};

export const resumeSkillKeywords = Array.from(new Set(skillDictionary.map((skill) => skill.label)));

const actionVerbRegex =
	/^(Led|Built|Created|Managed|Improved|Reduced|Increased|Migrated|Automated|Designed|Developed|Implemented|Optimized|Delivered|Owned|Coordinated|Launched|Analyzed|Supported|Established|Architected|Modernized)\b/i;
const dateRangeRegex =
	/\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+)?((?:19|20)\d{2})\s*(?:-|to|\u2013|\u2014)\s*(((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+)?(?:Present|Current|(?:19|20)\d{2}))\b/i;
const numericDateRangeRegex = /\b\d{1,2}\/(?:19|20)\d{2}\s*(?:-|to|\u2013|\u2014)\s*(?:Present|Current|Currently|\d{1,2}\/(?:19|20)\d{2})\b/i;
const titleWordsRegex =
	/\b(analyst|engineer|manager|director|specialist|lead|developer|consultant|designer|associate|coordinator|architect|principal|intern|representative|executive|researcher|professor|teacher|scientist|administrator|owner|officer|marketer|sales|product|program|project|devops|devsecops|platform|infrastructure)\b/i;

function unique(values: string[]) {
	const seen = new Set<string>();
	const output: string[] = [];

	for (const value of values) {
		const cleaned = value.trim().replace(/\s+/g, " ");
		const key = cleaned.toLowerCase();
		if (cleaned && !seen.has(key)) {
			seen.add(key);
			output.push(cleaned);
		}
	}

	return output;
}

function titleCaseLabel(value: string) {
	return value
		.replace(/[_-]+/g, " ")
		.replace(/\s+/g, " ")
		.trim()
		.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function escapeRegex(value: string) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitSkillLine(line: string) {
	const withoutBullet = line.replace(/^-\s+/, "").trim();
	const candidate = withoutBullet.includes(":") ? withoutBullet.split(":").slice(1).join(":") : withoutBullet;
	return candidate
		.split(/[,;/|]/)
		.map((skill) => skill.trim())
		.filter((skill) => skill.length > 1 && skill.length < 60 && !/^(tools?|platforms?|languages?|frameworks?)$/i.test(skill));
}

type SkillSignal = NonNullable<CandidateProfile["skillSignals"]>[number];

function addSkillSignal(signals: Map<string, SkillSignal>, name: string, source: SkillSignal["source"], confidence: SkillSignal["confidence"], occurrences = 1) {
	const cleaned = name.trim().replace(/\s+/g, " ");
	if (!cleaned || cleaned.length > 60) {
		return;
	}
	const key = cleaned.toLowerCase();
	const current = signals.get(key);
	const rank = { low: 1, medium: 2, high: 3 };

	if (!current) {
		signals.set(key, { name: cleaned, source, confidence, occurrences });
		return;
	}

	signals.set(key, {
		name: current.name,
		source: rank[confidence] > rank[current.confidence] ? source : current.source,
		confidence: rank[confidence] > rank[current.confidence] ? confidence : current.confidence,
		occurrences: current.occurrences + occurrences,
	});
}

function countOccurrences(text: string, key: string) {
	const matches = text.match(new RegExp(`(^|[^A-Za-z0-9+#])${escapeRegex(key)}([^A-Za-z0-9+#]|$)`, "gi"));
	return matches?.length ?? 0;
}

function extractSkillSignals(lines: string[], skillsLines: string[], experienceLines: string[], summaryLines: string[]) {
	const text = lines.join("\n");
	const experienceText = experienceLines.join("\n");
	const summaryText = summaryLines.join("\n");
	const explicitSkills = skillsLines.flatMap(splitSkillLine);
	const signals = new Map<string, SkillSignal>();

	for (const skill of explicitSkills) {
		addSkillSignal(signals, skill, "skills_section", "high");
	}

	for (const skill of skillDictionary) {
		const experienceOccurrences = countOccurrences(experienceText, skill.key);
		const summaryOccurrences = countOccurrences(summaryText, skill.key);
		const fullTextOccurrences = countOccurrences(text, skill.key);
		const isGeneric = /^(dashboard|dashboards|tools?|platforms?|systems?|process|processes)$/i.test(skill.label);

		if (experienceOccurrences > 0) {
			addSkillSignal(signals, skill.label, "experience", isGeneric ? "low" : "medium", experienceOccurrences);
			continue;
		}

		if (summaryOccurrences > 0) {
			addSkillSignal(signals, skill.label, "summary", isGeneric ? "low" : "medium", summaryOccurrences);
			continue;
		}

		if (fullTextOccurrences > 0) {
			if (/^(dashboard|dashboards)$/i.test(skill.label) && !/observability|analytics|reporting|business intelligence|bi/i.test(text)) {
				continue;
			}
			addSkillSignal(signals, skill.label, "full_text_dictionary", "low", fullTextOccurrences);
		}
	}

	return Array.from(signals.values())
		.sort((a, b) => {
			const confidenceRank = { high: 3, medium: 2, low: 1 };
			return confidenceRank[b.confidence] - confidenceRank[a.confidence] || b.occurrences - a.occurrences || a.name.localeCompare(b.name);
		})
		.slice(0, 90);
}

function extractSkills(skillSignals: SkillSignal[]) {
	return skillSignals.map((skill) => skill.name);
}

function likelyName(lines: string[]) {
	return lines.slice(0, 5).find((line) => {
		const words = line.split(/\s+/);
		return (
			words.length >= 2 &&
			words.length <= 4 &&
			words.every((word) => /^[A-Za-z][A-Za-z.'-]*$/.test(word)) &&
			!/@|https?:|linkedin|github|\d{3}/i.test(line)
		);
	});
}

function cleanLink(link: string) {
	const cleaned = link.replace(/[),.;]+$/, "");
	return /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
}

function extractContact(lines: string[]) {
	const text = lines.join("\n");
	const links = unique((text.match(/https?:\/\/[^\s)]+|(?:linkedin|github)\.com\/[^\s)]+/gi) ?? []).map(cleanLink));
	const linkedin = links.find((link) => /linkedin\.com/i.test(link));
	const github = links.find((link) => /github\.com/i.test(link));
	const website = links.find((link) => !/linkedin\.com|github\.com/i.test(link));
	const topSegments = lines
		.slice(0, 10)
		.flatMap((line) => line.split("|"))
		.map((segment) => segment.trim());
	const location = topSegments.find(
		(segment) =>
			segment.length <= 80 &&
			!/@|https?:|linkedin|github|PROFESSIONAL SUMMARY|CORE SKILLS/i.test(segment) &&
			/\b[A-Z][A-Za-z .'-]+,\s*[A-Z]{2}\b/.test(segment),
	);

	return {
		contact: {
			name: likelyName(lines),
			email: text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0],
			phone: text.match(/(?:\+?\d[\d .()/-]{8,}\d)/)?.[0]?.trim(),
			location,
			linkedin,
			github,
			website,
		},
		links,
	};
}

function bulletFromLine(line: string) {
	if (/^- /.test(line)) {
		return line.replace(/^- /, "").trim();
	}
	if (actionVerbRegex.test(line) && line.length < 260) {
		return line.trim();
	}
	return null;
}

function isPipeExperienceHeading(line: string) {
	const parts = line.split("|").map((part) => part.trim());
	if (parts.length < 4) {
		return false;
	}
	return titleWordsRegex.test(parts[0]) && (dateRangeRegex.test(parts.slice(3).join(" ")) || numericDateRangeRegex.test(parts.slice(3).join(" ")));
}

function isExperienceHeading(line: string) {
	return isPipeExperienceHeading(line) || looksLikeJobHeading(line);
}

function parseDateRange(value: string) {
	const match = value.match(dateRangeRegex)?.[0] ?? value.match(numericDateRangeRegex)?.[0];
	if (!match) {
		return {};
	}
	const [startDate, endDate] = match.split(/\s*(?:-|to|\u2013|\u2014)\s*/);
	return { startDate: startDate?.trim(), endDate: endDate?.trim() };
}

function mergeBullets(lines: string[]) {
	const bullets: string[] = [];
	for (const line of lines) {
		if (/^- /.test(line)) {
			bullets.push(line.replace(/^- /, "").trim());
			continue;
		}
		if (!bullets.length) {
			const actionBullet = bulletFromLine(line);
			if (actionBullet) {
				bullets.push(actionBullet);
			}
			continue;
		}
		if (!isExperienceHeading(line) && !dateRangeRegex.test(line) && !numericDateRangeRegex.test(line) && line.length < 240) {
			bullets[bullets.length - 1] = `${bullets[bullets.length - 1]} ${line}`.replace(/\s+/g, " ").trim();
		}
	}
	return bullets;
}

function splitAchievementSentences(lines: string[]) {
	return lines
		.join(" ")
		.split(/(?<=[.!?])\s+/)
		.map((sentence) => sentence.trim())
		.filter((sentence) => actionVerbRegex.test(sentence) && sentence.length > 35 && sentence.length < 300);
}

type ParsedExperienceHeading = {
	title?: string;
	company?: string;
	location?: string;
	startDate?: string;
	endDate?: string;
	description?: string;
};

function parseHeadingLine(line: string, previousLine?: string, nextLine?: string): ParsedExperienceHeading | null {
	if (isPipeExperienceHeading(line)) {
		const [title, company, location, ...rest] = line.split("|").map((part) => part.trim());
		const dateAndDescription = rest.join(" | ");
		const [datePart, ...descriptionParts] = dateAndDescription.split(":");
		return { title, company, location, ...parseDateRange(datePart), description: descriptionParts.join(":").trim() } satisfies ParsedExperienceHeading;
	}

	if (line.includes(" - ") && looksLikeDateRange(line)) {
		const parts = line.split(/\s+-\s+/).map((part) => part.trim());
		const datePart = parts.find((part) => looksLikeDateRange(part)) ?? parts.at(-1) ?? "";
		const nonDate = parts.filter((part) => part !== datePart);
		return {
			title: titleWordsRegex.test(nonDate[0] ?? "") ? nonDate[0] : nonDate[1],
			company: titleWordsRegex.test(nonDate[0] ?? "") ? nonDate[1] : nonDate[0],
			...parseDateRange(datePart),
		} satisfies ParsedExperienceHeading;
	}

	if (looksLikeDateRange(line)) {
		const cleaned = line.replace(dateRangeRegex, "").replace(numericDateRangeRegex, "").replace(/[,|-]+$/g, "").trim();
		const previousLooksLikeTitle = previousLine && titleWordsRegex.test(previousLine) && previousLine.length < 120;
		const currentLooksLikeTitle = titleWordsRegex.test(cleaned);
		return {
			title: currentLooksLikeTitle ? cleaned : previousLooksLikeTitle ? previousLine : undefined,
			company: currentLooksLikeTitle ? previousLine : cleaned || previousLine,
			...parseDateRange(line),
		} satisfies ParsedExperienceHeading;
	}

	if (nextLine && looksLikeDateRange(nextLine) && titleWordsRegex.test(line)) {
		return { title: line, ...parseDateRange(nextLine) } satisfies ParsedExperienceHeading;
	}

	return null;
}

function parseExperienceEntries(lines: string[]) {
	const entries: CandidateProfile["experience"] = [];
	let current:
		| {
				title?: string;
				company?: string;
				location?: string;
				startDate?: string;
				endDate?: string;
				bulletLines: string[];
		  }
		| null = null;

	const flush = () => {
		if (!current) {
			return;
		}
		entries.push({
			title: current.title,
			company: current.company,
			location: current.location,
			startDate: current.startDate,
			endDate: current.endDate,
			bullets: mergeBullets(current.bulletLines).length
				? mergeBullets(current.bulletLines)
				: splitAchievementSentences(current.bulletLines),
		});
	};

	for (let index = 0; index < lines.length; index += 1) {
		const line = lines[index];
		const heading = parseHeadingLine(line, lines[index - 1], lines[index + 1]);
		if (heading) {
			flush();
			current = { ...heading, bulletLines: [] };
			if (heading.description) {
				current.bulletLines.push(`- ${heading.description}`);
			}
			continue;
		}

		if (current) {
			current.bulletLines.push(line);
		}
	}

	flush();
	return entries.filter((entry) => entry.title || entry.company || entry.bullets.length);
}

function extractExperience(experienceLines: string[], additionalExperienceLines: string[]) {
	const primary = parseExperienceEntries(experienceLines);
	const additional = parseExperienceEntries(additionalExperienceLines);
	if (primary.length || additional.length) {
		return [...primary, ...additional];
	}

	const bullets = mergeBullets(experienceLines);
	const paragraphBullets = bullets.length ? bullets : splitAchievementSentences(experienceLines);
	return paragraphBullets.length ? [{ bullets: paragraphBullets }] : [];
}

function extractImpactHighlights(lines: string[]) {
	return mergeBullets(lines).filter((bullet) => bullet.length > 20);
}

function extractOrphanAchievementBullets(lines: string[]) {
	return mergeBullets(lines).filter((bullet) => bullet.length > 25);
}

const degreeRegex =
	/\b(Bachelor(?: of [A-Za-z ]+)?|BA|BS|BSc|Master(?: of [A-Za-z ]+)?|MA|MS|MSc|MBA|PhD|Doctor(?: of [A-Za-z ]+)?|Associate(?: of [A-Za-z ]+)?)\b/i;
const schoolRegex = /([A-Z][A-Za-z .,&'-]*(?:University|College|Institute|School|Academy|Polytechnic)[A-Za-z .,&'-]*)/;
const educationKeywordRegex = /\b(Bachelor|BA|BS|BSc|Master|MA|MS|MSc|MBA|PhD|Doctor|Associate|University|College|Institute|School|Academy|Polytechnic)\b/i;

function normalizeKey(value: string) {
	return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

function cleanDelimitedValue(value?: string) {
	if (!value) {
		return undefined;
	}
	const parts = value
		.split(/[,|;]/)
		.map((part) => part.trim())
		.filter(Boolean);
	const deduped = unique(parts);
	return deduped.join(", ").replace(/\s+/g, " ").trim() || undefined;
}

function stripDuplicatePhrase(value?: string) {
	if (!value) {
		return undefined;
	}
	const parts = value
		.split(/,\s*/)
		.map((part) => part.trim())
		.filter(Boolean);
	const output: string[] = [];
	const seen = new Set<string>();
	for (const part of parts) {
		const key = normalizeKey(part);
		if (key && !seen.has(key)) {
			seen.add(key);
			output.push(part);
		}
	}
	return output.join(", ") || undefined;
}

function parseEducationLine(line: string): CandidateProfile["education"][number] | null {
	if (!educationKeywordRegex.test(line)) {
		return null;
	}

	const year = line.match(/\b(19[5-9]\d|20[0-3]\d)\b/)?.[0];
	const withoutYear = line.replace(/\b(19[5-9]\d|20[0-3]\d)\b/g, "").replace(/\s+/g, " ").trim();
	const [left, ...rightParts] = withoutYear.split("|").map((part) => part.trim()).filter(Boolean);
	const degree = left?.match(degreeRegex)?.[0];
	const leftAfterDegree = degree ? left.replace(new RegExp(`^${escapeRegex(degree)}\\s*,?\\s*`, "i"), "").trim() : left;
	const schoolFromRight = rightParts.join(", ").match(schoolRegex)?.[1] ?? rightParts.join(", ");
	const school = schoolFromRight || withoutYear.match(schoolRegex)?.[1];
	const field = rightParts.length
		? leftAfterDegree || undefined
		: degree
			? leftAfterDegree.replace(schoolRegex, "").replace(/^,\s*|\s*,\s*$/g, "").trim() || undefined
			: undefined;

	const entry = {
		degree: stripDuplicatePhrase(cleanDelimitedValue(degree)),
		field: stripDuplicatePhrase(cleanDelimitedValue(field)),
		school: stripDuplicatePhrase(cleanDelimitedValue(school)),
		year,
	};

	if (!entry.degree && !entry.school) {
		return null;
	}

	return entry;
}

function extractEducation(lines: string[]) {
	return unique(lines)
		.map(parseEducationLine)
		.filter((entry): entry is CandidateProfile["education"][number] => Boolean(entry))
		.filter((entry, index, entries) => {
			const key = normalizeKey([entry.degree, entry.field, entry.school, entry.year].filter(Boolean).join(" "));
			return entries.findIndex((item) => normalizeKey([item.degree, item.field, item.school, item.year].filter(Boolean).join(" ")) === key) === index;
		})
		.slice(0, 6);
}

const genericCertificationFragments = /^(certified|certification|certificate|professional|associate|expert|specialist)$/i;
const certificationContextRegex = /\b(certified|certification|certificate|credential|license|licence|accredited|exam|CEH|CISSP|CISA|CISM|PMP|AWS|Azure|Google Cloud|GCP|CompTIA|Scrum|ITIL)\b/i;
const sectionLeakRegex = /\b(summary|experience|education|skills|employment|phone|email|linkedin|github)\b|@/i;

function splitCertificationLine(line: string) {
	const candidate = line.includes(":") ? line.split(":").slice(1).join(":") : line;
	return candidate
		.split(/[;,]/)
		.map((cert) => cert.trim().replace(/^-\s+/, ""))
		.filter(Boolean);
}

function mergeCertificationFragments(tokens: string[]) {
	const merged: string[] = [];
	for (let index = 0; index < tokens.length; index += 1) {
		const token = tokens[index];
		const next = tokens[index + 1];
		if (genericCertificationFragments.test(token) && next && !genericCertificationFragments.test(next)) {
			merged.push(`${token} ${next}`.replace(/\s+/g, " ").trim());
			index += 1;
			continue;
		}
		if (!genericCertificationFragments.test(token)) {
			merged.push(token);
		}
	}
	return merged;
}

function extractCertifications(certLines: string[]) {
	const tokens = mergeCertificationFragments(certLines.flatMap(splitCertificationLine));
	return unique(
		tokens.filter(
			(certification) =>
				certification.length > 3 &&
				certification.length <= 220 &&
				certificationContextRegex.test(certification) &&
				!sectionLeakRegex.test(certification),
		),
	).slice(0, 24);
}

function extractLanguages(lines: string[]) {
	const languageRegex = /\b(English|Armenian|Russian|Spanish|French|German)\b(?:\s*[-\u2013\u2014]\s*(Native|Fluent|Professional|Intermediate|Basic))?/i;
	return unique(lines.filter((line) => languageRegex.test(line))).slice(0, 10);
}

function confidence(input: {
	contactFound: number;
	contactIsComplete: boolean;
	educationCount: number;
	experienceBulletCount: number;
	experienceCount: number;
	hasValidationWarnings: boolean;
	lineCount: number;
	validationCap?: number;
	sectionCount: number;
	skillsCount: number;
	textLength: number;
}) {
	let score = 0;
	score += Math.min(input.contactFound, 5) * 7;
	score += input.skillsCount >= 30 ? 22 : input.skillsCount >= 10 ? 18 : input.skillsCount >= 5 ? 12 : input.skillsCount >= 1 ? 6 : 0;
	score += input.experienceCount ? 12 : 0;
	score += input.experienceBulletCount >= 15 ? 22 : input.experienceBulletCount >= 5 ? 18 : input.experienceBulletCount >= 1 ? 12 : 0;
	score += input.educationCount ? 10 : 0;
	score += Math.min(input.sectionCount, 7) * 3;
	if (input.textLength > 2000 && input.lineCount <= 5) score -= 25;
	if (input.textLength > 2000 && input.experienceBulletCount === 0) score -= 18;
	if (input.textLength > 2000 && input.educationCount === 0) score -= 10;
	const cleanEnoughForPerfect =
		input.contactIsComplete &&
		input.sectionCount > 0 &&
		input.experienceBulletCount > 0 &&
		input.educationCount > 0 &&
		!input.hasValidationWarnings;
	const caps = [
		cleanEnoughForPerfect ? 100 : 95,
		input.hasValidationWarnings ? 90 : 100,
		input.validationCap ?? 100,
		input.experienceBulletCount === 0 ? 70 : 100,
	];
	return Math.max(0, Math.min(...caps, Math.round(score)));
}

export function extractionConfidenceLabel(confidenceValue: number) {
	if (confidenceValue >= 90) return "Strong extraction";
	if (confidenceValue >= 70) return "Good, review recommended";
	if (confidenceValue >= 50) return "Partial extraction";
	return "Low confidence";
}

export function extractCandidateProfile(text: string): CandidateProfile {
	const { lines, normalizedText } = normalizeResumeText(text);
	const detectedSections = detectResumeSections(lines);
	classifyResumeBlocks(lines);
	const summaryLines = sectionLines(lines, detectedSections, "summary");
	const skillLines = sectionLines(lines, detectedSections, "skills");
	const impactLines = sectionLines(lines, detectedSections, "achievements");
	const experienceLines = sectionLines(lines, detectedSections, "experience");
	const additionalExperienceLines: string[] = [];
	const educationLines = sectionLines(lines, detectedSections, "education");
	const certificationLines = sectionLines(lines, detectedSections, "certifications");
	const languageLines = sectionLines(lines, detectedSections, "languages");
	const projectLines = sectionLines(lines, detectedSections, "projects");
	const { contact, links } = extractContact(lines);
	const skillSignals = extractSkillSignals(lines, skillLines, experienceLines, summaryLines);
	const skills = extractSkills(skillSignals);
	const sectionImpactHighlights = extractImpactHighlights(impactLines);
	const experience = extractExperience(experienceLines, additionalExperienceLines);
	const experienceBulletCount = experience.reduce((count, item) => count + item.bullets.length, 0);
	const impactHighlights =
		experienceBulletCount === 0 && sectionImpactHighlights.length === 0
			? extractOrphanAchievementBullets(lines)
			: sectionImpactHighlights;
	const education = extractEducation(educationLines);
	const certifications = extractCertifications(certificationLines);
	const languages = extractLanguages(languageLines.length ? languageLines : lines);
	const projects = projectLines.length
		? [{ description: projectLines.slice(0, 4).join(" "), bullets: projectLines.map(bulletFromLine).filter((line): line is string => Boolean(line)) }]
		: [];
	const stats = {
		lineCount: lines.length,
		skillsCount: skills.length,
		experienceCount: experience.length,
		experienceBulletCount: experienceBulletCount + impactHighlights.length,
		impactHighlightsCount: impactHighlights.length,
		educationCount: education.length,
		certificationCount: certifications.length,
		languageCount: languages.length,
		linkCount: links.length,
	};
	const contactFound = Object.values(contact).filter(Boolean).length;
	const contactIsComplete = contactFound >= 6 && Boolean(contact.name && contact.email && contact.phone && contact.location);
	const initialConfidence = confidence({
		contactFound,
		contactIsComplete,
		educationCount: stats.educationCount,
		experienceBulletCount: stats.experienceBulletCount,
		experienceCount: stats.experienceCount,
		hasValidationWarnings: false,
		lineCount: stats.lineCount,
		sectionCount: detectedSections.length,
		skillsCount: stats.skillsCount,
		textLength: normalizedText.length,
	});
	const baseWarnings = [
		...(stats.lineCount <= 5 && normalizedText.length > 2000 ? ["Parsed resume text has too few logical lines."] : []),
		...(stats.experienceBulletCount ? [] : ["No experience bullets detected."]),
		...(stats.educationCount ? [] : ["No education section detected."]),
		...(stats.skillsCount >= 5 ? [] : ["Few skills detected."]),
		...(initialConfidence < 60 ? ["Profile extraction may be incomplete."] : []),
	];
	const profile: CandidateProfile = {
		profileReviewStatus: "extracted",
		contact,
		summary: summaryLines.slice(0, 4).join(" ") || undefined,
		skills,
		skillSignals,
		impactHighlights,
		experience,
		education,
		certifications,
		languages,
		projects,
		links,
		extraction: {
			detectedSections,
			warnings: baseWarnings,
			confidence: initialConfidence,
			stats,
		},
		rawTextHash: createHash("sha256").update(normalizedText).digest("hex"),
	};
	const validation = validateCandidateProfile(profile);
	const combinedWarnings = Array.from(new Set([...baseWarnings, ...validation.warnings]));
	const adjustedConfidence = confidence({
		contactFound,
		contactIsComplete,
		educationCount: stats.educationCount,
		experienceBulletCount: stats.experienceBulletCount,
		experienceCount: stats.experienceCount,
		hasValidationWarnings: combinedWarnings.length > 0,
		lineCount: stats.lineCount,
		sectionCount: detectedSections.length,
		skillsCount: stats.skillsCount,
		textLength: normalizedText.length,
		validationCap: validation.confidenceCap,
	});
	const warnings =
		profile.extraction.confidence > adjustedConfidence && combinedWarnings.length
			? Array.from(new Set([...combinedWarnings, "Very high confidence blocked because validation warnings exist."]))
			: combinedWarnings;

	return {
		...profile,
		extraction: {
			...profile.extraction,
			confidence: adjustedConfidence,
			confidenceLabel: extractionConfidenceLabel(adjustedConfidence),
			validation,
			warnings,
		},
	};
}
