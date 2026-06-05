import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";

import { analyzeResume } from "@/lib/ai/resume-analyzer";
import { db } from "@/lib/db/client";
import { resumes, resumeScores } from "@/lib/db/schema";
import { errorJson, localErrorDetails, okJson } from "@/lib/http/api-response";
import type { CandidateProfile } from "@/lib/resume/extract-profile";
import { updateProfileRequestSchema } from "@/lib/resume/profile-review-schema";

export const runtime = "nodejs";

type RouteContext = {
	params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
	try {
		return await handleGet(context);
	} catch (error) {
		if (process.env.NODE_ENV !== "production") console.error("[resume-profile:get]", error);
		return errorJson("PROFILE_READ_FAILED", "Could not load resume profile.", 500, localErrorDetails(error));
	}
}

async function handleGet(context: RouteContext) {
	const { id } = await context.params;
	const [resume] = await db.select().from(resumes).where(eq(resumes.id, id)).limit(1);

	if (!resume) {
		return NextResponse.json({ ok: false, error: "Resume not found." }, { status: 404 });
	}

	if (!resume.profileJson) {
		return NextResponse.json({ ok: false, error: "This resume does not have an extracted profile yet." }, { status: 409 });
	}

	const profile = {
		...(resume.profileJson as CandidateProfile),
		profileReviewStatus: resume.profileReviewStatus as CandidateProfile["profileReviewStatus"],
	};

	return okJson({
		resumeId: resume.id,
		profile,
		profileReviewStatus: resume.profileReviewStatus,
	});
}

export async function PUT(request: NextRequest, context: RouteContext) {
	try {
		return await handlePut(request, context);
	} catch (error) {
		if (process.env.NODE_ENV !== "production") console.error("[resume-profile:put]", error);
		return errorJson("PROFILE_SAVE_FAILED", "Could not save reviewed profile.", 500, localErrorDetails(error));
	}
}

async function handlePut(request: NextRequest, context: RouteContext) {
	const { id } = await context.params;
	const payload = updateProfileRequestSchema.safeParse(await request.json());

	if (!payload.success) {
		return NextResponse.json(
			{ ok: false, error: payload.error.issues[0]?.message ?? "Invalid profile update." },
			{ status: 400 },
		);
	}

	const [resume] = await db.select().from(resumes).where(eq(resumes.id, id)).limit(1);

	if (!resume) {
		return NextResponse.json({ ok: false, error: "Resume not found." }, { status: 404 });
	}

	if (!resume.profileJson) {
		return NextResponse.json({ ok: false, error: "This resume does not have an extracted profile yet." }, { status: 409 });
	}

	const profile = {
		...payload.data.profile,
		profileReviewStatus: payload.data.status,
	};

	const [updated] = await db
		.update(resumes)
		.set({
			profileJson: profile,
			profileEditedJson: payload.data.status === "edited" ? profile : resume.profileEditedJson,
			profileReviewStatus: payload.data.status,
		})
		.where(eq(resumes.id, id))
		.returning();
	const analysis = await analyzeResume({
		parsedText: updated.parsedText ?? "",
		profile: profile as CandidateProfile,
	});
	const [score] = await db
		.insert(resumeScores)
		.values({
			resumeId: updated.id,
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

	return okJson({
		resumeId: updated.id,
		profile,
		profileReviewStatus: updated.profileReviewStatus,
		scores: {
			overallScore: score.overallScore,
			atsScore: score.atsScore,
			clarityScore: score.clarityScore,
			keywordScore: score.keywordScore,
			experienceScore: score.experienceScore,
			formattingScore: score.formattingScore,
			scoreLabel: score.scoreLabel,
			scoreCapped: (score.scoreWarningsJson as string[] | null)?.length ? true : false,
			scoreCapReasons: (score.scoreWarningsJson as string[] | null) ?? [],
		},
	});
}
