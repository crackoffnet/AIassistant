import { createHash } from "node:crypto";

import { skillDictionary } from "@/lib/resume/skill-dictionary";

const resumeSkillKeywords = skillDictionary.map((skill) => skill.label);

export type ParsedJobDescription = {
	title?: string;
	company?: string;
	requiredSkills: string[];
	preferredSkills: string[];
	responsibilities: string[];
	seniority?: string;
	keywords: string[];
	rawTextHash: string;
};

function unique(values: string[]) {
	return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}

function hasKeyword(text: string, keyword: string) {
	return new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text);
}

function lines(text: string) {
	return text
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean);
}

function skillsNearSignals(jobDescription: string, signals: string[]) {
	const jdLines = lines(jobDescription);
	const matchingLines = jdLines.filter((line) => signals.some((signal) => new RegExp(signal, "i").test(line)));
	const scope = matchingLines.join("\n") || jobDescription;
	return resumeSkillKeywords.filter((skill) => hasKeyword(scope, skill));
}

export function parseJobDescription(input: {
	jobDescription: string;
	targetTitle?: string;
	company?: string;
}): ParsedJobDescription {
	const text = input.jobDescription.trim();
	const keywords = resumeSkillKeywords.filter((skill) => hasKeyword(text, skill));
	const requiredSkills = skillsNearSignals(text, ["required", "must have", "qualifications", "requirements"]);
	const preferredSkills = skillsNearSignals(text, ["nice to have", "preferred", "plus", "bonus"]);
	const responsibilities = lines(text)
		.filter((line) => /^[-*]\s+|^•\s+/.test(line) || /\b(responsible|partner|build|lead|own|analyz|manage|design|develop)\b/i.test(line))
		.map((line) => line.replace(/^[-*]\s+|^•\s+/, ""))
		.slice(0, 12);
	const seniority = text.match(/\b(junior|mid|senior|lead|principal|manager|director)\b/i)?.[0]?.toLowerCase();

	return {
		title: input.targetTitle,
		company: input.company,
		requiredSkills: unique(requiredSkills.length ? requiredSkills : keywords),
		preferredSkills: unique(preferredSkills.filter((skill) => !requiredSkills.includes(skill))),
		responsibilities,
		seniority,
		keywords: unique(keywords),
		rawTextHash: createHash("sha256").update(text).digest("hex"),
	};
}
