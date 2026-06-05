import type { CandidateProfile } from "@/lib/resume/extract-profile";

export type ProfileValidationResult = {
	warnings: string[];
	errors: string[];
	confidenceCap?: number;
	fieldIssues: {
		contact?: string[];
		education?: string[];
		certifications?: string[];
		sections?: string[];
		skills?: string[];
	};
};

const genericCertificationFragments = /^(certified|certification|certificate|professional|associate|expert|specialist)$/i;

function pushIssue(
	fieldIssues: ProfileValidationResult["fieldIssues"],
	field: keyof ProfileValidationResult["fieldIssues"],
	message: string,
) {
	fieldIssues[field] = [...(fieldIssues[field] ?? []), message];
}

function normalized(value: string) {
	return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

function hasRepeatedPhrase(value: string) {
	const parts = value
		.split(/[,|;]/)
		.map(normalized)
		.filter((part) => part.length > 4);
	const seen = new Set<string>();
	for (const part of parts) {
		if (seen.has(part)) {
			return true;
		}
		seen.add(part);
	}
	return false;
}

function cap(current: number | undefined, next: number) {
	return current === undefined ? next : Math.min(current, next);
}

export function validateCandidateProfile(profile: CandidateProfile): ProfileValidationResult {
	const warnings: string[] = [];
	const errors: string[] = [];
	const fieldIssues: ProfileValidationResult["fieldIssues"] = {};
	let confidenceCap: number | undefined;
	const stats = profile.extraction.stats;

	if (!profile.contact.name) {
		warnings.push("Name was not extracted.");
		pushIssue(fieldIssues, "contact", "Name missing.");
		confidenceCap = cap(confidenceCap, 75);
	}

	if (profile.contact.location && profile.contact.location.length > 80) {
		warnings.push("Contact location looks suspiciously long.");
		pushIssue(fieldIssues, "contact", "Location looks suspicious.");
		confidenceCap = cap(confidenceCap, 70);
	}

	if (!profile.contact.email && !profile.contact.phone && !profile.contact.linkedin) {
		warnings.push("Few contact details were extracted.");
		pushIssue(fieldIssues, "contact", "Email, phone, and LinkedIn are missing.");
		confidenceCap = cap(confidenceCap, 82);
	}

	const duplicatedEducation = profile.education.some((item) =>
		[item.degree, item.field, item.school].filter(Boolean).some((value) => hasRepeatedPhrase(String(value))),
	);
	if (duplicatedEducation) {
		warnings.push("Education appears duplicated.");
		pushIssue(fieldIssues, "education", "Education appears duplicated.");
		confidenceCap = cap(confidenceCap, 78);
	}

	const orphanCertification = profile.certifications.some((certification) => genericCertificationFragments.test(certification.trim()));
	if (orphanCertification) {
		warnings.push("Certification fragment detected.");
		pushIssue(fieldIssues, "certifications", "Certification fragment detected.");
		confidenceCap = cap(confidenceCap, 78);
	}

	if (profile.certifications.some((certification) => certification.length > 220)) {
		warnings.push("One or more certifications look too long and may include unrelated resume text.");
		pushIssue(fieldIssues, "certifications", "Certification is too long.");
		confidenceCap = cap(confidenceCap, 78);
	}

	if (profile.certifications.some((certification) => /@|linkedin|professional summary|experience|education|skills/i.test(certification))) {
		warnings.push("Certification extraction may include unrelated contact or section text.");
		pushIssue(fieldIssues, "certifications", "Certification may include unrelated text.");
		confidenceCap = cap(confidenceCap, 80);
	}

	const sectionBadgeKeys = profile.extraction.detectedSections.map((section) => normalized(section.label || section.name));
	if (sectionBadgeKeys.length !== new Set(sectionBadgeKeys).size) {
		warnings.push("Duplicate sections detected.");
		pushIssue(fieldIssues, "sections", "Duplicate section labels detected.");
		confidenceCap = cap(confidenceCap, 88);
	}

	const lowConfidenceSkills = profile.skillSignals?.filter((skill) => skill.confidence === "low") ?? [];
	if (profile.skillSignals?.length && lowConfidenceSkills.length > Math.max(12, profile.skillSignals.length * 0.6)) {
		warnings.push("Skills list includes many low-confidence full-text matches.");
		pushIssue(fieldIssues, "skills", "Skills list includes many low-confidence full-text matches.");
		confidenceCap = cap(confidenceCap, 90);
	}

	if (profile.skills.some((skill) => skill.length < 2 || /^(and|or|the|with|using)$/i.test(skill))) {
		warnings.push("Some extracted skills look invalid; review the skills list.");
		pushIssue(fieldIssues, "skills", "Invalid skill tokens detected.");
		confidenceCap = cap(confidenceCap, 86);
	}

	if (stats.lineCount <= 5 && profile.rawTextHash && stats.experienceCount === 0) {
		warnings.push("Extracted document has very few logical lines; review parsing quality.");
		confidenceCap = cap(confidenceCap, 55);
	}

	if (stats.lineCount > 40 && stats.experienceCount > 0 && stats.experienceBulletCount === 0) {
		warnings.push("Experience was detected, but no bullets or achievement sentences were extracted.");
		pushIssue(fieldIssues, "sections", "Experience bullets missing.");
		confidenceCap = cap(confidenceCap, 70);
	}

	if (stats.experienceBulletCount === 0) {
		warnings.push("Experience bullets missing.");
		pushIssue(fieldIssues, "sections", "Experience bullets missing.");
		confidenceCap = cap(confidenceCap, 70);
	}

	if (!profile.extraction.detectedSections.length && stats.lineCount > 25) {
		warnings.push("No resume sections were detected in a multi-line document.");
		pushIssue(fieldIssues, "sections", "No sections detected.");
		confidenceCap = cap(confidenceCap, 70);
	}

	return {
		warnings: Array.from(new Set(warnings)),
		errors,
		confidenceCap,
		fieldIssues,
	};
}
