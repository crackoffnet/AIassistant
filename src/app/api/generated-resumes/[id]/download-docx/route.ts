import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";

import { db } from "@/lib/db/client";
import { generatedResumes } from "@/lib/db/schema";
import { errorJson, localErrorDetails } from "@/lib/http/api-response";
import { generateTailoredCvDocx } from "@/lib/resume/export-docx";
import type { TailoredCvContentJson } from "@/lib/resume/generate-tailored-cv";

export const runtime = "nodejs";

type RouteContext = {
	params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
	try {
		return await handleGet(context);
	} catch (error) {
		if (process.env.NODE_ENV !== "production") console.error("[generated-resume:docx]", error);
		return errorJson("DOCX_DOWNLOAD_FAILED", "Could not download tailored CV DOCX.", 500, localErrorDetails(error));
	}
}

async function handleGet(context: RouteContext) {
	const { id } = await context.params;
	const [generatedResume] = await db.select().from(generatedResumes).where(eq(generatedResumes.id, id)).limit(1);

	if (!generatedResume) {
		return NextResponse.json({ ok: false, error: "Generated resume not found." }, { status: 404 });
	}

	const buffer = await generateTailoredCvDocx({
		contentJson: generatedResume.generatedContentJson as TailoredCvContentJson,
	});

	return new NextResponse(new Uint8Array(buffer), {
		headers: {
			"Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
			"Content-Disposition": 'attachment; filename="scorecruit-tailored-cv.docx"',
		},
	});
}
