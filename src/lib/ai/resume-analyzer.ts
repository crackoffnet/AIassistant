import type { CandidateProfile } from "@/lib/resume/extract-profile";

export type ResumeAnalysis = {
	overallScore: number;
	atsScore: number;
	clarityScore: number;
	keywordScore: number;
	experienceScore: number;
	formattingScore: number;
	scoreLabel: "Strong" | "Good" | "Needs improvement" | "Weak";
	scoreCapped: boolean;
	scoreCapReasons: string[];
	strengths: string[];
	issues: string[];
	recommendations: string[];
};

const commonRoleKeywords = new Set([
	"analytics",
	"api",
	"cloud",
	"customer",
	"data",
	"design",
	"engineer",
	"growth",
	"javascript",
	"leadership",
	"manager",
	"marketing",
	"product",
	"python",
	"react",
	"sales",
	"sql",
	"typescript",
]);

function clamp(score: number) {
	return Math.max(0, Math.min(100, Math.round(score)));
}

function scoreLabel(score: number): ResumeAnalysis["scoreLabel"] {
	if (score >= 90) return "Strong";
	if (score >= 75) return "Good";
	if (score >= 60) return "Needs improvement";
	return "Weak";
}

function applyCaps(score: number, caps: Array<{ value: number; reason: string }>) {
	const activeCaps = caps.filter((cap) => score > cap.value);
	const cappedScore = activeCaps.reduce((current, cap) => Math.min(current, cap.value), score);
	return {
		score: clamp(cappedScore),
		reasons: activeCaps.map((cap) => cap.reason),
	};
}

function hasMeasurableAchievements(text: string) {
	return /(\d+%|\$\d+|\d+x|\b\d{2,}\b|increased|reduced|improved|grew|saved|launched|migrated)/i.test(text);
}

function coreContactCompleteness(profile?: CandidateProfile) {
	const contact = profile?.contact;
	if (!contact) {
		return 0;
	}

	return [
		Boolean(contact.name),
		Boolean(contact.email),
		Boolean(contact.phone || contact.location),
		Boolean(contact.linkedin || contact.github || contact.website || contact.location),
	].filter(Boolean).length;
}

function hasSkillsSection(text: string) {
	return /(^|\n)\s*(skills|technical skills|core skills|core competencies)\s*[:\n]?/i.test(text);
}

function keywordOverlap(text: string, targetRole?: string) {
	const resumeWords = new Set(text.toLowerCase().match(/[a-z][a-z+#.-]{2,}/g) ?? []);
	const targetWords =
		targetRole
			?.toLowerCase()
			.match(/[a-z][a-z+#.-]{2,}/g)
			?.filter((word) => commonRoleKeywords.has(word) || word.length > 4) ?? [];

	if (!targetWords.length) {
		return 0.72;
	}

	const matched = targetWords.filter((word) => resumeWords.has(word)).length;
	return matched / targetWords.length;
}

function hasContactSignals(text: string) {
	return {
		email: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text),
		phone: /(\+?\d[\d .()/-]{8,}\d)/.test(text),
		linkedin: /linkedin\.com\/in\//i.test(text),
		github: /github\.com\//i.test(text),
	};
}

export async function analyzeResume(input: {
	parsedText: string;
	profile?: CandidateProfile;
	targetRole?: string;
}): Promise<ResumeAnalysis> {
	if ((process.env.AI_PROVIDER ?? "mock") !== "mock") {
		throw new Error("Only AI_PROVIDER=mock is supported in the local-first foundation.");
	}

	const text = input.parsedText.trim();
	const wordCount = text.split(/\s+/).filter(Boolean).length;
	const charCount = text.length;
	const measurable = hasMeasurableAchievements(text);
	const skills = hasSkillsSection(text);
	const overlap = keywordOverlap(text, input.targetRole);
	const hasSections = /(experience|education|projects|summary|skills)/gi.test(text);
	const contact = hasContactSignals(text);
	const profileContact = input.profile?.contact;
	const contactCount =
		Object.values(contact).filter(Boolean).length +
		[profileContact?.email, profileContact?.phone, profileContact?.linkedin, profileContact?.github].filter(Boolean).length;
	const skillsCount = input.profile?.skills.length ?? (skills ? 8 : 0);
	const bulletCount =
		input.profile?.extraction.stats.experienceBulletCount ??
		input.profile?.experience.reduce((count, item) => count + item.bullets.length, 0) ??
		0;
	const detectedSectionCount = input.profile?.extraction.detectedSections.length ?? 0;
	const extractionConfidence = input.profile?.extraction.confidence ?? 65;
	const validationWarnings = input.profile?.extraction.warnings ?? [];
	const reviewStatus = input.profile?.profileReviewStatus ?? "extracted";
	const profileReviewed = reviewStatus === "reviewed" || reviewStatus === "edited";
	const reviewPending = !profileReviewed;
	const skillSignals = input.profile?.skillSignals ?? [];
	const lowConfidenceSkillCount = skillSignals.filter((skill) => skill.confidence === "low").length;
	const highOrMediumSkillCount = skillSignals.filter((skill) => skill.confidence !== "low").length || skillsCount;
	const coreContact = coreContactCompleteness(input.profile);
	const profileCompleteness =
		(coreContact / 4) * 28 +
		Math.min(highOrMediumSkillCount, 12) * 2 +
		Math.min(bulletCount, 10) * 2.4 +
		(input.profile?.education.length ? 12 : 0) +
		(input.profile?.certifications.length ? 6 : 0);

	const veryShortPenalty = charCount < 500 ? 18 : 0;
	const lengthScore = wordCount < 80 ? 38 : wordCount < 250 ? 66 : 82;
	const rawAtsScore = clamp(
		44 + (hasSections ? 10 : 0) + Math.min(detectedSectionCount, 7) * 3 + (skills ? 8 : 0) + Math.min(contactCount, 4) * 6 + (text.includes("\t") ? -8 : 0) - veryShortPenalty,
	);
	const clarityScore = clamp(lengthScore + (measurable ? 8 : -5) + (hasSections ? 6 : 0) - veryShortPenalty);
	const keywordScore = clamp(32 + overlap * 48 + Math.min(highOrMediumSkillCount, 12) * 2 + Math.min(lowConfidenceSkillCount, 8) - (input.targetRole && overlap < 0.35 ? 8 : 0));
	const rawExperienceScore = clamp(38 + (measurable ? 22 : -8) + Math.min(bulletCount, 18) * 2 + (wordCount > 220 ? 8 : 0) - veryShortPenalty);
	const formattingScore = clamp(58 + Math.min(detectedSectionCount || (hasSections ? 4 : 0), 7) * 4 + (contactCount ? 6 : 0) + (wordCount > 900 ? -6 : 0) - veryShortPenalty);
	const atsCap = applyCaps(rawAtsScore, [
		...(reviewPending ? [{ value: 92, reason: "Score capped until extracted profile is reviewed." }] : []),
		...(validationWarnings.some((warning) => /low-confidence full-text matches|skills/i.test(warning))
			? [{ value: 94, reason: "ATS score capped because some skills are low confidence." }]
			: []),
		...(validationWarnings.length ? [{ value: 96, reason: "ATS score capped because validation warnings exist." }] : []),
	]);
	const experienceCap = applyCaps(rawExperienceScore, [
		...(reviewPending ? [{ value: 92, reason: "Score capped until extracted profile is reviewed." }] : []),
		...(validationWarnings.length || extractionConfidence < 90 || !profileReviewed
			? [{ value: 96, reason: "Experience score capped until extraction is clean and reviewed." }]
			: []),
	]);
	const atsScore = atsCap.score;
	const experienceScore = experienceCap.score;
	const cappedKeywordScore = reviewPending ? Math.min(keywordScore, 95) : keywordScore;
	const rawOverallScore = clamp(
		(atsScore * 0.2 +
			clarityScore * 0.2 +
			cappedKeywordScore * 0.18 +
			experienceScore * 0.18 +
			formattingScore * 0.14 +
			extractionConfidence * 0.06 +
			Math.min(profileCompleteness, 100) * 0.04),
	);
	const overallCap = applyCaps(rawOverallScore, [
		...(reviewPending ? [{ value: 90, reason: "Score capped until extracted profile is reviewed." }] : []),
		...(validationWarnings.length ? [{ value: 92, reason: "Score capped because validation warnings exist." }] : []),
	]);
	const overallScore = overallCap.score;
	const scoreCapReasons = Array.from(new Set([
		...(reviewPending ? ["Score capped until extracted profile is reviewed."] : []),
		...overallCap.reasons,
		...atsCap.reasons,
		...experienceCap.reasons,
	]));

	return {
		overallScore,
		atsScore,
		clarityScore,
		keywordScore: cappedKeywordScore,
		experienceScore,
		formattingScore,
		scoreLabel: scoreLabel(overallScore),
		scoreCapped: scoreCapReasons.length > 0,
		scoreCapReasons,
		strengths: [
			...(contactCount ? ["Includes contact signals that help recruiters and ATS systems identify the candidate."] : []),
			skillsCount ? `Includes ${skillsCount} extracted skill signals for matching.` : "Has enough structure to begin scoring locally.",
			measurable || bulletCount >= 8
				? "Uses measurable achievement language that strengthens credibility."
				: "Provides role context that can be sharpened with metrics.",
			input.targetRole && overlap >= 0.35
				? "Target role context overlaps with extracted resume keywords."
				: "General resume readiness was assessed.",
		],
		issues: [
			...(charCount < 500 ? ["Parsed resume text is under 500 characters, so the score is intentionally conservative."] : []),
			...(profileContact?.email ? [] : ["Add a clear email address."]),
			...(profileContact?.phone ? [] : ["Add a clear phone number."]),
			...(profileContact?.linkedin ? [] : ["Add a LinkedIn profile if it is relevant and up to date."]),
			...(skillsCount ? [] : ["A clear skills section would improve ATS and keyword scores."]),
			...(measurable || bulletCount >= 8 ? [] : ["Add numbers, outcomes, and scope to make impact easier to verify."]),
			...(input.targetRole && overlap < 0.35
				? [`Extracted text has low keyword overlap with "${input.targetRole}".`]
				: []),
		],
		recommendations: [
			bulletCount >= 8 ? "Keep the strongest measurable bullets near the top of each recent role." : "Lead each recent role with a concise impact statement.",
			measurable || bulletCount >= 8
				? "Trim lower-impact bullets so the strongest outcomes are easiest to scan."
				: "Add measurable outcomes to two or three bullets in the most relevant experience.",
			input.targetRole && overlap >= 0.35
				? `Mirror important terms from "${input.targetRole}" where they accurately match your experience.`
				: input.targetRole
					? `Add truthful, role-relevant examples that connect your experience to "${input.targetRole}".`
					: "Add a target role to get sharper keyword and positioning feedback.",
		],
	};
}
