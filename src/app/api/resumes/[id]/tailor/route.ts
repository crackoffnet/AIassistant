import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db/client";
import { generatedResumes, jobDescriptions, resumes } from "@/lib/db/schema";
import { errorJson, localErrorDetails, okJson } from "@/lib/http/api-response";
import { parseJobDescription } from "@/lib/jobs/parse-job-description";
import type { CandidateProfile } from "@/lib/resume/extract-profile";
import { generateTailoredCv } from "@/lib/resume/generate-tailored-cv";

export const runtime = "nodejs";

const tailorRequestSchema = z.object({
	jobDescription: z.string().trim().min(50, "Paste a job description with at least 50 characters.").max(30_000),
	targetTitle: z.string().trim().max(160).optional(),
	company: z.string().trim().max(160).optional(),
});

type RouteContext = {
	params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
	try {
		return await handlePost(request, context);
	} catch (error) {
		if (process.env.NODE_ENV !== "production") console.error("[resume-tailor]", error);
		return errorJson("TAILORED_CV_FAILED", "Could not generate tailored CV.", 500, localErrorDetails(error));
	}
}

async function handlePost(request: NextRequest, context: RouteContext) {
	const { id } = await context.params;
	const body = tailorRequestSchema.safeParse(await request.json());

	if (!body.success) {
		return NextResponse.json(
			{ ok: false, error: body.error.issues[0]?.message ?? "Invalid job description." },
			{ status: 400 },
		);
	}

	const [resume] = await db.select().from(resumes).where(eq(resumes.id, id)).limit(1);

	if (!resume) {
		return NextResponse.json({ ok: false, error: "Resume not found." }, { status: 404 });
	}

	if (!resume.profileJson) {
		return NextResponse.json(
			{ ok: false, error: "This resume does not have an extracted profile yet." },
			{ status: 409 },
		);
	}

	const storedProfile = (resume.profileEditedJson ?? resume.profileJson) as CandidateProfile;
	const profile = {
		...storedProfile,
		profileReviewStatus: resume.profileReviewStatus as CandidateProfile["profileReviewStatus"],
	};
	const extractionConfidence = profile.extraction?.confidence ?? 0;
	const profileReviewed = profile.profileReviewStatus === "reviewed" || profile.profileReviewStatus === "edited";

	if (extractionConfidence < 50 && !profileReviewed) {
		return NextResponse.json(
			{
				ok: false,
				error: "Structured profile extraction confidence is too low. Review or edit the extracted profile before generating a tailored CV.",
				warnings: profile.extraction?.warnings ?? [],
			},
			{ status: 409 },
		);
	}

	const parsedJob = parseJobDescription({
		jobDescription: body.data.jobDescription,
		targetTitle: body.data.targetTitle,
		company: body.data.company,
	});
	const generated = await generateTailoredCv({
		candidateProfile: profile,
		jobDescription: body.data.jobDescription,
		targetTitle: body.data.targetTitle,
		company: body.data.company,
	});

	await db.insert(jobDescriptions).values({
		userId: null,
		title: body.data.targetTitle ?? "Untitled job description",
		company: body.data.company,
		descriptionText: body.data.jobDescription,
		parsedRequirementsJson: parsedJob,
	});

	const [generatedResume] = await db
		.insert(generatedResumes)
		.values({
			userId: null,
			sourceResumeId: resume.id,
			targetJobTitle: body.data.targetTitle,
			targetCompany: body.data.company,
			jobDescriptionText: body.data.jobDescription,
			generatedTitle: generated.title,
			generatedSummary: generated.summary,
			generatedContentJson: generated.contentJson,
			generatedMarkdown: generated.markdown,
			format: "markdown",
			status: "generated",
			warningsJson: generated.warnings,
		})
		.returning();

	return okJson({
		generatedResumeId: generatedResume.id,
		title: generated.title,
		summary: generated.summary,
		contentJson: generated.contentJson,
		markdown: generated.markdown,
		warnings: generated.warnings,
		match: generated.match,
		matchedSkills: generated.match.matchedSkills,
		missingRequiredSkills: generated.match.missingRequiredSkills,
		missingPreferredSkills: generated.match.missingPreferredSkills,
	});
}
