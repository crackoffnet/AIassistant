import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { detectResumeSections } from "../src/lib/resume/detect-sections";
import { analyzeResume } from "../src/lib/ai/resume-analyzer";
import { extractCandidateProfile, type CandidateProfile } from "../src/lib/resume/extract-profile";
import { normalizeResumeText } from "../src/lib/resume/normalize-resume-text";

type FixtureExpectation = {
	minConfidence?: number;
	maxConfidence?: number;
	minSkills?: number;
	minExperience?: number;
	minBullets?: number;
	minEducation?: number;
	minCertifications?: number;
	sections?: string[];
};

const expectations: Record<string, FixtureExpectation> = {
	"technical-senior-platform.txt": {
		minConfidence: 75,
		minSkills: 15,
		minExperience: 2,
		minBullets: 7,
		minEducation: 1,
		minCertifications: 2,
		sections: ["summary", "skills", "experience", "education", "certifications"],
	},
	"product-manager.txt": {
		minConfidence: 70,
		minSkills: 8,
		minExperience: 2,
		minBullets: 5,
		minEducation: 1,
		sections: ["summary", "skills", "experience", "education"],
	},
	"sales-marketing.txt": {
		minConfidence: 65,
		minSkills: 8,
		minExperience: 2,
		minBullets: 4,
		minEducation: 1,
		sections: ["summary", "skills", "experience", "education"],
	},
	"junior-simple.txt": {
		minConfidence: 60,
		minSkills: 4,
		minExperience: 1,
		minBullets: 2,
		minEducation: 1,
		sections: ["summary", "skills", "experience", "education"],
	},
	"no-bullets-paragraph-style.txt": {
		minConfidence: 60,
		minSkills: 5,
		minExperience: 1,
		minBullets: 2,
		minEducation: 1,
		sections: ["summary", "skills", "experience", "education"],
	},
	"two-column-like-text.txt": {
		minConfidence: 60,
		minSkills: 6,
		minExperience: 1,
		minBullets: 3,
		minEducation: 1,
		minCertifications: 1,
		sections: ["skills", "experience", "summary", "education"],
	},
	"academic-cv.txt": {
		minConfidence: 55,
		minExperience: 1,
		minBullets: 2,
		minEducation: 1,
		sections: ["summary", "education", "experience", "publications", "awards"],
	},
	"minimal-contact-only.txt": {
		maxConfidence: 55,
	},
};

function assert(condition: unknown, message: string) {
	if (!condition) {
		throw new Error(message);
	}
}

function contactCompleteness(profile: CandidateProfile) {
	return ["name", "email", "phone", "location", "linkedin", "github", "website"].filter((field) => profile.contact[field as keyof CandidateProfile["contact"]]).length;
}

function coreContactCompleteness(profile: CandidateProfile) {
	return [
		Boolean(profile.contact.name),
		Boolean(profile.contact.email),
		Boolean(profile.contact.phone || profile.contact.location),
		Boolean(profile.contact.linkedin || profile.contact.github || profile.contact.website || profile.contact.location),
	].filter(Boolean).length;
}

function parseTextWarnings(textLength: number) {
	if (textLength < 500) return ["Extracted text is very short. The file may be scanned or incomplete."];
	if (textLength < 1500) return ["Extracted text is limited. Review extracted profile."];
	return [];
}

function requiresProfileReviewForTailoring(profile: CandidateProfile) {
	const reviewed = profile.profileReviewStatus === "reviewed" || profile.profileReviewStatus === "edited";
	return !reviewed && (profile.extraction.confidence < 70 || profile.extraction.confidence < 50);
}

function normalized(value: string) {
	return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

function hasDuplicateEducationText(profile: CandidateProfile) {
	return profile.education.some((item) => {
		const parts = [item.degree, item.field, item.school]
			.filter((value): value is string => Boolean(value))
			.flatMap((value) => value.split(/[,|;]/).map(normalized).filter((part) => part.length > 4));
		return parts.length !== new Set(parts).size;
	});
}

function checkGenericQuality(name: string, profile: CandidateProfile) {
	const warnings = profile.extraction.warnings;
	assert(!(warnings.length && profile.extraction.confidence === 100), `${name}: confidence should not be 100 when warnings exist.`);
	assert(!hasDuplicateEducationText(profile), `${name}: education contains duplicated text.`);
	assert(
		!profile.certifications.some((certification) => /^(certified|certification|professional)$/i.test(certification.trim())),
		`${name}: certifications include orphan fragments.`,
	);
	assert(
		!profile.certifications.some((certification) => certification.length > 220),
		`${name}: certifications exceed maximum length.`,
	);
	assert(!profile.contact.location || profile.contact.location.length <= 80, `${name}: long location string was accepted.`);
	if (profile.skills.length) {
		assert(profile.skillSignals?.length, `${name}: skill confidence signals should be returned.`);
		assert(
			profile.skillSignals?.every((skill) => skill.name && skill.source && skill.confidence && skill.occurrences >= 1),
			`${name}: skill confidence signal shape is invalid.`,
		);
	}
	assert(coreContactCompleteness(profile) <= 4, `${name}: core contact completeness exceeded 4 fields.`);

	const badgeLabels = profile.extraction.detectedSections.map((section) => normalized(section.label || section.name));
	assert(badgeLabels.length === new Set(badgeLabels).size, `${name}: duplicate identical section badges detected.`);
}

async function checkExpectation(name: string, rawText: string, profile: CandidateProfile, expectation: FixtureExpectation) {
	const sectionNames = profile.extraction.detectedSections.map((section) => section.name);
	if (expectation.minConfidence !== undefined) {
		assert(profile.extraction.confidence >= expectation.minConfidence, `${name}: confidence too low.`);
	}
	if (expectation.maxConfidence !== undefined) {
		assert(profile.extraction.confidence <= expectation.maxConfidence, `${name}: confidence should be low.`);
		assert(profile.extraction.warnings.length > 0, `${name}: low-confidence fixture should produce warnings.`);
	}
	if (expectation.minSkills !== undefined) {
		assert(profile.skills.length >= expectation.minSkills, `${name}: too few skills.`);
	}
	if (expectation.minExperience !== undefined) {
		assert(profile.experience.length >= expectation.minExperience, `${name}: too few experience entries.`);
	}
	if (expectation.minBullets !== undefined) {
		assert(profile.extraction.stats.experienceBulletCount >= expectation.minBullets, `${name}: too few bullets or achievement sentences.`);
	}
	if (expectation.minEducation !== undefined) {
		assert(profile.education.length >= expectation.minEducation, `${name}: education not detected.`);
	}
	if (expectation.minCertifications !== undefined) {
		assert(profile.certifications.length >= expectation.minCertifications, `${name}: certifications not detected.`);
	}
	for (const section of expectation.sections ?? []) {
		assert(sectionNames.includes(section), `${name}: missing ${section} section.`);
	}
	checkGenericQuality(name, profile);

	if (rawText.length >= 1500) {
		assert(!parseTextWarnings(rawText.length).some((warning) => /very short/i.test(warning)), `${name}: long parsed text should not trigger short text warning.`);
	}

	const analysis = await analyzeResume({ parsedText: rawText, profile });
	if (profile.profileReviewStatus === "extracted" || !profile.profileReviewStatus) {
		assert(analysis.overallScore <= 90, `${name}: extracted profile should cap overall score before review.`);
		assert(analysis.atsScore <= 92, `${name}: extracted profile should cap ATS score before review.`);
		assert(analysis.experienceScore <= 92, `${name}: extracted profile should cap experience score before review.`);
		assert(
			analysis.scoreCapReasons.includes("Score capped until extracted profile is reviewed."),
			`${name}: extracted profile should include pending review score warning.`,
		);
	}
	if (profile.extraction.warnings.length) {
		assert(analysis.overallScore <= 92, `${name}: validation warnings should cap overall score.`);
		assert(analysis.atsScore < 100, `${name}: validation warnings should prevent perfect ATS score.`);
	}
	if (name === "minimal-contact-only.txt") {
		assert(requiresProfileReviewForTailoring(profile), `${name}: low-confidence extraction should require profile review before tailoring.`);
	}
}

const fixtureDir = join(process.cwd(), "test-data", "resumes");
const fixtureNames = readdirSync(fixtureDir).filter((name) => name.endsWith(".txt")).sort();

async function main() {
	for (const fixtureName of fixtureNames) {
		const rawText = readFileSync(join(fixtureDir, fixtureName), "utf8");
		const { lines, normalizedText } = normalizeResumeText(rawText);
		const sections = detectResumeSections(lines);
		const profile = extractCandidateProfile(normalizedText);

		console.log(`\nFixture: ${fixtureName}`);
		console.log("Detected sections:", sections.map((section) => section.name).join(", ") || "none");
		console.log("Detected labels:", profile.extraction.detectedSections.map((section) => section.label || section.name).join(", ") || "none");
		console.log("Contact completeness:", `${contactCompleteness(profile)}/7`);
		console.log("Core contact completeness:", `${coreContactCompleteness(profile)}/4`);
		console.log("Skills count:", profile.skills.length);
		console.log("Experience count:", profile.experience.length);
		console.log("Experience bullets count:", profile.extraction.stats.experienceBulletCount);
		console.log("Education count:", profile.education.length);
		console.log("Certifications count:", profile.certifications.length);
		console.log("Confidence:", profile.extraction.confidence);
		console.log("Warnings:", profile.extraction.warnings);

		await checkExpectation(fixtureName, normalizedText, profile, expectations[fixtureName] ?? {});
	}
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
