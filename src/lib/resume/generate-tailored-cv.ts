import { calculateJobMatchScore, type MatchScoreResult } from "@/lib/jobs/match-score";
import { parseJobDescription } from "@/lib/jobs/parse-job-description";
import type { CandidateProfile } from "@/lib/resume/extract-profile";

export type TailoredCvContentJson = {
	contact: CandidateProfile["contact"];
	headline: string;
	summary: string;
	skills: string[];
	experience: CandidateProfile["experience"];
	education: CandidateProfile["education"];
	certifications: string[];
	missingSkills: string[];
};

export type TailoredCvInput = {
	candidateProfile: CandidateProfile;
	jobDescription: string;
	targetTitle?: string;
	company?: string;
};

function includesAny(value: string, terms: string[]) {
	const lower = value.toLowerCase();
	return terms.some((term) => lower.includes(term.toLowerCase()));
}

function reorderExperience(profile: CandidateProfile, terms: string[]) {
	return profile.experience.map((item) => ({
		...item,
		bullets: [...item.bullets].sort((a, b) => Number(includesAny(b, terms)) - Number(includesAny(a, terms))),
	}));
}

export async function generateTailoredCv(input: TailoredCvInput): Promise<{
	title: string;
	summary: string;
	contentJson: TailoredCvContentJson;
	markdown: string;
	warnings: string[];
	match: MatchScoreResult;
}> {
	const parsedJob = parseJobDescription(input);
	const match = calculateJobMatchScore({
		candidateProfile: input.candidateProfile,
		parsedJob,
	});
	const matchingSkills = input.candidateProfile.skills.filter((skill) =>
		match.matchedSkills.some((matched) => skill.toLowerCase().includes(matched.toLowerCase()) || matched.toLowerCase().includes(skill.toLowerCase())),
	);
	const remainingSkills = input.candidateProfile.skills.filter((skill) => !matchingSkills.includes(skill));
	const orderedSkills = [...matchingSkills, ...remainingSkills].slice(0, 18);
	const missingSkills = Array.from(new Set([...match.missingRequiredSkills, ...match.missingPreferredSkills]));
	const title = input.targetTitle ?? parsedJob.title ?? "Tailored Resume Draft";
	const candidateName = input.candidateProfile.contact.name ?? "Candidate";
	const headline = [title, input.company ?? parsedJob.company].filter(Boolean).join(" for ");
	const summary =
		input.candidateProfile.summary ??
		[
			`${candidateName} has an extracted resume profile with ${input.candidateProfile.skills.length} skill signals.`,
			matchingSkills.length ? `Relevant extracted skills include ${matchingSkills.slice(0, 6).join(", ")}.` : undefined,
		]
			.filter(Boolean)
			.join(" ");
	const orderedExperience = reorderExperience(input.candidateProfile, [...parsedJob.keywords, ...parsedJob.requiredSkills]);
	const profileReviewed = input.candidateProfile.profileReviewStatus === "reviewed" || input.candidateProfile.profileReviewStatus === "edited";
	const contentJson: TailoredCvContentJson = {
		contact: input.candidateProfile.contact,
		headline,
		summary,
		skills: orderedSkills,
		experience: orderedExperience,
		education: input.candidateProfile.education,
		certifications: input.candidateProfile.certifications,
		missingSkills,
	};
	const warnings = [
		"Generated CV uses only extracted/reviewed resume facts. Review before applying.",
		"No new experience, employers, dates, certifications, or skills were invented.",
		...(profileReviewed ? ["Using reviewed profile."] : []),
		...(!profileReviewed && input.candidateProfile.extraction?.warnings.length && input.candidateProfile.extraction?.confidence >= 70
			? ["Review extracted profile before using generated CV."]
			: []),
		...(!profileReviewed && input.candidateProfile.extraction?.confidence < 70
			? ["Strong warning: review the extracted profile before using this tailored CV because extraction confidence is below the recommended threshold."]
			: []),
		...(!profileReviewed && input.candidateProfile.extraction?.confidence < 50
			? ["Structured profile extraction is incomplete. Tailored CV generation may be limited."]
			: []),
		...(input.candidateProfile.extraction?.stats.experienceBulletCount === 0
			? ["No experience bullets were detected, so generated CV may be incomplete."]
			: []),
		...missingSkills.map((skill) => `JD asks for ${skill}, but it was not found in the uploaded resume profile.`),
	];
	const markdown = [
		`# ${candidateName}`,
		headline ? `**${headline}**` : undefined,
		input.candidateProfile.contact.email,
		input.candidateProfile.contact.phone,
		input.candidateProfile.contact.linkedin,
		"",
		"## Summary",
		summary,
		"",
		"## Skills",
		...(orderedSkills.length ? orderedSkills.map((skill) => `- ${skill}`) : ["- No skills extracted from the uploaded resume."]),
		"",
		"## Experience",
		...(orderedExperience.length
			? orderedExperience.flatMap((item) => [
					`### ${[item.title, item.company].filter(Boolean).join(" - ") || "Experience"}`,
					...item.bullets.map((bullet) => `- ${bullet}`),
				])
			: ["- No experience bullets extracted from the uploaded resume."]),
		"",
		"## Education",
		...(input.candidateProfile.education.length
			? input.candidateProfile.education.map((item) => `- ${[item.degree, item.field, item.school, item.year].filter(Boolean).join(", ")}`)
			: ["- No education details extracted."]),
		...(input.candidateProfile.certifications.length
			? ["", "## Certifications", ...input.candidateProfile.certifications.map((item) => `- ${item}`)]
			: []),
	].filter((line) => line !== undefined).join("\n");

	return {
		title,
		summary,
		contentJson,
		markdown,
		warnings,
		match,
	};
}
