import type { ParsedJobDescription } from "@/lib/jobs/parse-job-description";
import type { CandidateProfile } from "@/lib/resume/extract-profile";

export type MatchScoreResult = {
	overallMatchScore: number;
	skillMatchScore: number;
	experienceMatchScore: number;
	keywordMatchScore: number;
	matchedSkills: string[];
	missingRequiredSkills: string[];
	missingPreferredSkills: string[];
	matchReasons: string[];
	risks: string[];
};

function clamp(score: number) {
	return Math.max(0, Math.min(100, Math.round(score)));
}

function normalized(values: string[]) {
	return values.map((value) => value.toLowerCase());
}

function overlaps(candidateSkills: string[], jobSkills: string[]) {
	const lowerCandidate = normalized(candidateSkills);
	return jobSkills.filter((skill) => lowerCandidate.some((candidateSkill) => candidateSkill.includes(skill.toLowerCase()) || skill.toLowerCase().includes(candidateSkill)));
}

function hasMetric(text: string) {
	return /(\d+%|\$\d+|\d+x|\b\d{2,}\b|reduced|improved|increased|migrated|automated|optimized|decreased|saved)/i.test(text);
}

export function calculateJobMatchScore(input: {
	candidateProfile: CandidateProfile;
	parsedJob: ParsedJobDescription;
}): MatchScoreResult {
	const candidateSkills = input.candidateProfile.skills;
	const matchedRequired = overlaps(candidateSkills, input.parsedJob.requiredSkills);
	const matchedPreferred = overlaps(candidateSkills, input.parsedJob.preferredSkills);
	const matchedKeywords = overlaps(candidateSkills, input.parsedJob.keywords);
	const missingRequiredSkills = input.parsedJob.requiredSkills.filter((skill) => !matchedRequired.includes(skill));
	const missingPreferredSkills = input.parsedJob.preferredSkills.filter((skill) => !matchedPreferred.includes(skill));
	const allBullets = input.candidateProfile.experience.flatMap((item) => item.bullets);
	const measurableBullets = allBullets.filter(hasMetric);
	const relevantTitle = input.candidateProfile.experience.some((item) =>
		input.parsedJob.title ? item.title?.toLowerCase().includes(input.parsedJob.title.toLowerCase().split(/\s+/)[0] ?? "") : false,
	);
	const requiredRatio = input.parsedJob.requiredSkills.length ? matchedRequired.length / input.parsedJob.requiredSkills.length : 0.75;
	const preferredRatio = input.parsedJob.preferredSkills.length ? matchedPreferred.length / input.parsedJob.preferredSkills.length : 0.5;
	const keywordRatio = input.parsedJob.keywords.length ? matchedKeywords.length / input.parsedJob.keywords.length : 0.5;
	const skillMatchScore = clamp(requiredRatio * 75 + preferredRatio * 25);
	const experienceMatchScore = clamp(45 + Math.min(measurableBullets.length, 6) * 7 + (relevantTitle ? 12 : 0));
	const keywordMatchScore = clamp(keywordRatio * 100);
	const overallMatchScore = clamp(skillMatchScore * 0.5 + experienceMatchScore * 0.28 + keywordMatchScore * 0.22);

	return {
		overallMatchScore,
		skillMatchScore,
		experienceMatchScore,
		keywordMatchScore,
		matchedSkills: Array.from(new Set([...matchedRequired, ...matchedPreferred, ...matchedKeywords])),
		missingRequiredSkills,
		missingPreferredSkills,
		matchReasons: [
			...(matchedRequired.length ? [`Matched required skills: ${matchedRequired.join(", ")}.`] : []),
			...(measurableBullets.length ? [`Found ${measurableBullets.length} measurable achievement bullets.`] : []),
			...(relevantTitle ? ["Resume title appears relevant to the target role."] : []),
		],
		risks: [
			...missingRequiredSkills.map((skill) => `Missing required skill: ${skill}.`),
			...(measurableBullets.length ? [] : ["No measurable achievement bullets were found in extracted experience."]),
		],
	};
}
