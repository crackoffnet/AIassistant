import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const optionalEmail = z.string().trim().max(254).email().optional().or(z.literal(""));
const optionalUrlText = z
	.string()
	.trim()
	.max(300)
	.refine((value) => !value || /^https?:\/\/|^(linkedin|github)\.com\//i.test(value), "Use a valid URL or professional profile path.")
	.optional()
	.or(z.literal(""));

const contactSchema = z.object({
	name: optionalText(120),
	email: optionalEmail,
	phone: optionalText(40),
	location: optionalText(120),
	linkedin: optionalUrlText,
	github: optionalUrlText,
	website: optionalUrlText,
});

const experienceSchema = z.object({
	title: optionalText(160),
	company: optionalText(160),
	location: optionalText(120),
	startDate: optionalText(40),
	endDate: optionalText(40),
	bullets: z.array(z.string().trim().min(1).max(500)).max(30),
});

const educationSchema = z.object({
	school: optionalText(180),
	degree: optionalText(180),
	field: optionalText(180),
	year: optionalText(40),
});

const skillSignalSchema = z.object({
	name: z.string().trim().min(1).max(80),
	source: z.enum(["skills_section", "experience", "summary", "full_text_dictionary"]),
	confidence: z.enum(["high", "medium", "low"]),
	occurrences: z.number().int().min(1).max(10_000),
});

export const reviewedCandidateProfileSchema = z
	.object({
		profileReviewStatus: z.enum(["extracted", "reviewed", "edited"]).optional(),
		contact: contactSchema,
		summary: optionalText(2000),
		skills: z.array(z.string().trim().min(1).max(80)).max(120),
		skillSignals: z.array(skillSignalSchema).max(120).optional(),
		impactHighlights: z.array(z.string().trim().min(1).max(500)).max(40),
		experience: z.array(experienceSchema).max(25),
		education: z.array(educationSchema).max(12),
		certifications: z.array(z.string().trim().min(1).max(220)).max(40),
		languages: z.array(z.string().trim().min(1).max(80)).max(20),
		projects: z
			.array(
				z.object({
					name: optionalText(160),
					description: optionalText(1000),
					bullets: z.array(z.string().trim().min(1).max(500)).max(20),
				}),
			)
			.max(12)
			.optional(),
		links: z.array(z.string().trim().min(1).max(300)).max(30),
		extraction: z.unknown().optional(),
		rawTextHash: z.string().trim().max(160),
	})
	.refine((profile) => profile.skills.length === new Set(profile.skills.map((skill) => skill.toLowerCase())).size, {
		message: "Skills must be unique.",
		path: ["skills"],
	});

export const updateProfileRequestSchema = z.object({
	profile: reviewedCandidateProfileSchema,
	status: z.enum(["reviewed", "edited"]).default("edited"),
});
