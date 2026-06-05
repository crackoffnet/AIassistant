import { desc, eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";

import { db } from "@/lib/db/client";
import { generatedResumes, resumes, resumeScores } from "@/lib/db/schema";
import { errorJson, localErrorDetails, okJson } from "@/lib/http/api-response";

export const runtime = "nodejs";

type RouteContext = {
	params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
	try {
		return await handleGet(context);
	} catch (error) {
		if (process.env.NODE_ENV !== "production") console.error("[resume:get]", error);
		return errorJson("RESUME_READ_FAILED", "Could not load resume.", 500, localErrorDetails(error));
	}
}

async function handleGet(context: RouteContext) {
	const { id } = await context.params;
	const [resume] = await db.select().from(resumes).where(eq(resumes.id, id)).limit(1);

	if (!resume) {
		return NextResponse.json({ ok: false, error: "Resume not found." }, { status: 404 });
	}

	const [latestScore] = await db
		.select()
		.from(resumeScores)
		.where(eq(resumeScores.resumeId, id))
		.orderBy(desc(resumeScores.createdAt))
		.limit(1);
	const generated = await db
		.select()
		.from(generatedResumes)
		.where(eq(generatedResumes.sourceResumeId, id))
		.orderBy(desc(generatedResumes.createdAt))
		.limit(20);

	return okJson({
		resume,
		score: latestScore
			? {
					...latestScore,
					overallScore: resume.profileReviewStatus === "extracted" ? Math.min(latestScore.overallScore, 90) : latestScore.overallScore,
					atsScore: resume.profileReviewStatus === "extracted" ? Math.min(latestScore.atsScore, 92) : latestScore.atsScore,
					experienceScore: resume.profileReviewStatus === "extracted" ? Math.min(latestScore.experienceScore, 92) : latestScore.experienceScore,
					scoreWarningsJson:
						resume.profileReviewStatus === "extracted"
							? Array.from(new Set(["Score capped until extracted profile is reviewed.", ...((latestScore.scoreWarningsJson as string[] | null) ?? [])]))
							: latestScore.scoreWarningsJson,
				}
			: null,
		generatedResumes: generated,
	});
}
