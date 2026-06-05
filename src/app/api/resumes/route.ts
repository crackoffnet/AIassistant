import { desc, eq } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { resumes, resumeScores } from "@/lib/db/schema";
import { errorJson, localErrorDetails, okJson } from "@/lib/http/api-response";

export const runtime = "nodejs";

export async function GET() {
	try {
		const rows = await db.select().from(resumes).orderBy(desc(resumes.createdAt)).limit(20);
		const items = await Promise.all(
			rows.map(async (resume) => {
				const [score] = await db
					.select()
					.from(resumeScores)
					.where(eq(resumeScores.resumeId, resume.id))
					.orderBy(desc(resumeScores.createdAt))
					.limit(1);
				return {
					id: resume.id,
					originalFilename: resume.originalFilename,
					createdAt: resume.createdAt?.toISOString?.() ?? String(resume.createdAt),
					status: resume.status,
					overallScore: score?.overallScore === undefined || score?.overallScore === null
						? null
						: resume.profileReviewStatus === "extracted"
							? Math.min(score.overallScore, 90)
							: score.overallScore,
					profileReviewStatus: resume.profileReviewStatus,
				};
			}),
		);

		return okJson({ resumes: items });
	} catch (error) {
		if (process.env.NODE_ENV !== "production") console.error("[resumes:list]", error);
		return errorJson("RESUMES_LIST_FAILED", "Could not load recent resumes.", 500, localErrorDetails(error));
	}
}
