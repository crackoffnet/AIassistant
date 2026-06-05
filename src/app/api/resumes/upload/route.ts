import { NextResponse, type NextRequest } from "next/server";
import { nanoid } from "nanoid";

import { analyzeResume } from "@/lib/ai/resume-analyzer";
import { db } from "@/lib/db/client";
import { auditLogs, resumes, resumeScores, usageEvents } from "@/lib/db/schema";
import { errorJson, localErrorDetails, okJson } from "@/lib/http/api-response";
import { detectResumeSections } from "@/lib/resume/detect-sections";
import { extractCandidateProfile } from "@/lib/resume/extract-profile";
import { normalizeResumeText } from "@/lib/resume/normalize-resume-text";
import { parseResumeFile } from "@/lib/resume/parse-resume";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { createResumeStorageKey, uploadFile } from "@/lib/storage/storage";
import { uploadResumeFormSchema, validateResumeFile } from "@/lib/validators/resume";

export const runtime = "nodejs";

function getRequestKey(request: NextRequest) {
	const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
	return forwarded || "local-dev";
}

async function hashIp(value: string) {
	const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
	return Array.from(new Uint8Array(hash))
		.map((byte) => byte.toString(16).padStart(2, "0"))
		.join("");
}

function parseFailedResponse(input: {
	message?: string;
	details?: string;
	code?: string;
	suggestions?: string[];
	warnings?: string[];
}) {
	return NextResponse.json(
		{
			ok: false,
			code: input.code ?? "RESUME_PARSE_FAILED",
			message: input.message ?? "We could not extract readable text from this resume.",
			details: input.details,
			warnings: input.warnings ?? [],
			suggestions: input.suggestions ?? [
				"Upload a DOCX version",
				"Upload a text-based PDF instead of a scanned PDF",
				"Try another PDF, DOC, or DOCX export",
			],
		},
		{ status: 422 },
	);
}

function uploadFailure(error: unknown) {
	if (process.env.NODE_ENV !== "production") {
		console.error("[resume-upload]", error);
	}

	const detail = localErrorDetails(error);
	const looksLikeDbError = /column .* does not exist|relation .* does not exist|insert|database|postgres|sql/i.test(detail ?? "");

	return errorJson(
		looksLikeDbError ? "DB_INSERT_FAILED" : "RESUME_UPLOAD_FAILED",
		looksLikeDbError
			? "Could not save resume analysis. Please run database migrations and try again."
			: "Could not process resume upload.",
		500,
		detail,
	);
}

export async function POST(request: NextRequest) {
	try {
		return await handleUpload(request);
	} catch (error) {
		return uploadFailure(error);
	}
}

async function handleUpload(request: NextRequest) {
	const requestKey = getRequestKey(request);
	const rateLimit = checkRateLimit({
		key: `resume-upload:${requestKey}`,
		limit: 10,
		windowMs: 60_000,
	});

	if (!rateLimit.ok) {
		return errorJson("RATE_LIMITED", "Too many upload attempts. Try again shortly.", 429);
	}

	const formData = await request.formData();
	const metadata = uploadResumeFormSchema.safeParse({
		targetRole: formData.get("targetRole") ?? undefined,
	});

	if (!metadata.success) {
		return errorJson("INVALID_UPLOAD", metadata.error.issues[0]?.message ?? "Invalid upload.", 400);
	}

	const turnstile = await verifyTurnstileToken(
		(formData.get("turnstileToken") as string | null) ?? request.headers.get("cf-turnstile-response"),
		requestKey,
	);

	if (!turnstile.ok) {
		return errorJson("TURNSTILE_FAILED", "Turnstile verification failed.", 403);
	}

	const file = formData.get("resume");

	if (!(file instanceof File)) {
		return errorJson("RESUME_FILE_REQUIRED", "Resume file is required.", 400);
	}

	const fileError = validateResumeFile(file);
	if (fileError) {
		return errorJson("INVALID_RESUME_FILE", fileError, 400);
	}

	const resumeId = crypto.randomUUID();
	const storageKey = createResumeStorageKey(resumeId, `${nanoid(8)}-${file.name}`);
	const fileBuffer = Buffer.from(await file.arrayBuffer());

	await uploadFile({
		key: storageKey,
		body: fileBuffer,
		contentType: file.type,
	});

	const parsedResume = await parseResumeFile({
		fileBuffer,
		filename: file.name,
		mimeType: file.type,
	});

	if (!parsedResume.ok) {
		const [resume] = await db
			.insert(resumes)
			.values({
				id: resumeId,
				userId: null,
				originalFilename: file.name,
				storageKey,
				mimeType: file.type,
				sizeBytes: file.size,
				parsedText: null,
				parsedMethod: parsedResume.method,
				parseWarningsJson: parsedResume.warnings,
				status: "parse_failed",
			})
			.returning();

		await db.insert(auditLogs).values({
			userId: null,
			action: "resume.upload.parse_failed",
			metadataJson: {
				resumeId: resume.id,
				mimeType: file.type,
				sizeBytes: file.size,
				targetRole: metadata.data.targetRole,
				parseMethod: parsedResume.method,
				parseErrorCode: parsedResume.errorCode,
				details: parsedResume.details,
			},
			ipHash: requestKey === "local-dev" ? null : await hashIp(requestKey),
		});

		return parseFailedResponse({
			code: parsedResume.errorCode,
			message: parsedResume.message,
			details: parsedResume.details,
			suggestions: parsedResume.suggestions,
			warnings: parsedResume.warnings,
		});
	}

	const profile = extractCandidateProfile(parsedResume.normalizedText);
	profile.profileReviewStatus = "extracted";
	const normalized = normalizeResumeText(parsedResume.normalizedText);
	const detectedSections = detectResumeSections(normalized.lines);
	const parseQualityWarnings = [
		...parsedResume.warnings,
		...(parsedResume.textLength < 500
			? ["Extracted text is very short. The file may be scanned or incomplete."]
			: parsedResume.textLength < 1500
				? ["Extracted text is limited. Review extracted profile."]
				: []),
	];
	const extractionWarnings = [
		...profile.extraction.warnings,
		...(profile.extraction.confidence < 50
			? ["Structured profile extraction is incomplete. Tailored CV generation may be limited."]
			: []),
	];

	const [resume] = await db
		.insert(resumes)
		.values({
			id: resumeId,
			userId: null,
			originalFilename: file.name,
			storageKey,
			mimeType: file.type,
			sizeBytes: file.size,
			parsedText: parsedResume.normalizedText,
			parsedMethod: parsedResume.method,
			parsedTextLength: parsedResume.textLength,
			parsedLinesJson: normalized.lines,
			detectedSectionsJson: detectedSections,
			parseWarningsJson: parsedResume.warnings,
			profileJson: profile,
			profileReviewStatus: "extracted",
			extractionConfidence: profile.extraction.confidence,
			status: "analyzed",
		})
		.returning();

	const analysis = await analyzeResume({
		parsedText: parsedResume.normalizedText,
		profile,
		targetRole: metadata.data.targetRole,
	});

	const [score] = await db
		.insert(resumeScores)
		.values({
			resumeId: resume.id,
			overallScore: analysis.overallScore,
			atsScore: analysis.atsScore,
			clarityScore: analysis.clarityScore,
			keywordScore: analysis.keywordScore,
			experienceScore: analysis.experienceScore,
			formattingScore: analysis.formattingScore,
			recommendationsJson: analysis.recommendations,
			strengthsJson: analysis.strengths,
			issuesJson: analysis.issues,
			scoreLabel: analysis.scoreLabel,
			scoreWarningsJson: analysis.scoreCapReasons,
		})
		.returning();

	await db.insert(auditLogs).values({
		userId: null,
		action: "resume.upload.analyzed",
		metadataJson: {
			resumeId: resume.id,
			scoreId: score.id,
			mimeType: file.type,
			sizeBytes: file.size,
			targetRole: metadata.data.targetRole,
			parseMethod: parsedResume.method,
			parseWarningsCount: parsedResume.warnings.length,
			parsedTextLength: parsedResume.textLength,
			pages: parsedResume.metadata.pages,
			profileHash: profile.rawTextHash,
			extractionConfidence: profile.extraction.confidence,
		},
		ipHash: requestKey === "local-dev" ? null : await hashIp(requestKey),
	});

	await db.insert(usageEvents).values({
		userId: null,
		eventType: "resume_analysis",
		units: 1,
		metadataJson: { resumeId: resume.id, scoreId: score.id },
	});

	return okJson({
		resumeId: resume.id,
		scoreId: score.id,
		parseMethod: parsedResume.method,
		parsedTextLength: parsedResume.textLength,
		lineCount: parsedResume.metadata.lineCount,
		pages: parsedResume.metadata.pages,
		warnings: parseQualityWarnings,
		extractionConfidence: profile.extraction.confidence,
		extractionWarnings,
		detectedSections: profile.extraction.detectedSections,
		profileReviewStatus: "extracted",
		profileSummary: {
			name: profile.contact.name,
			email: profile.contact.email,
			phone: profile.contact.phone,
			location: profile.contact.location,
			linkedin: profile.contact.linkedin,
			github: profile.contact.github,
			website: profile.contact.website,
			lineCount: profile.extraction.stats.lineCount,
			skillsCount: profile.skills.length,
			experienceBulletsCount: profile.experience.reduce((count, item) => count + item.bullets.length, 0),
			achievementBulletsCount: profile.extraction.stats.experienceBulletCount,
			experienceCount: profile.experience.length,
			educationCount: profile.education.length,
			certificationsCount: profile.certifications.length,
			linksCount: profile.links.length,
			topSkills: profile.skills.slice(0, 12),
			links: profile.links,
		},
		profile,
		parse: {
			method: parsedResume.method,
			textLength: parsedResume.textLength,
			lineCount: parsedResume.metadata.lineCount,
			pages: parsedResume.metadata.pages,
			warnings: parseQualityWarnings,
		},
		score: analysis,
		scores: {
			overallScore: analysis.overallScore,
			atsScore: analysis.atsScore,
			clarityScore: analysis.clarityScore,
			keywordScore: analysis.keywordScore,
			experienceScore: analysis.experienceScore,
			formattingScore: analysis.formattingScore,
			scoreLabel: analysis.scoreLabel,
			scoreCapped: analysis.scoreCapped,
			scoreCapReasons: analysis.scoreCapReasons,
		},
		strengths: analysis.strengths,
		issues: analysis.issues,
		recommendations: analysis.recommendations,
	});
}
