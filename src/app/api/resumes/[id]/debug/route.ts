import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";

import { db } from "@/lib/db/client";
import { resumes } from "@/lib/db/schema";
import { errorJson, localErrorDetails } from "@/lib/http/api-response";
import { detectResumeSections } from "@/lib/resume/detect-sections";
import { normalizeResumeText } from "@/lib/resume/normalize-resume-text";

export const runtime = "nodejs";

type RouteContext = {
	params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
	try {
		return await handleGet(context);
	} catch (error) {
		if (process.env.NODE_ENV !== "production") console.error("[resume-debug]", error);
		return errorJson("RESUME_DEBUG_FAILED", "Could not load resume debug data.", 500, localErrorDetails(error));
	}
}

async function handleGet(context: RouteContext) {
	if (process.env.APP_ENV === "production") {
		return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
	}

	const { id } = await context.params;
	const [resume] = await db.select().from(resumes).where(eq(resumes.id, id)).limit(1);

	if (!resume) {
		return NextResponse.json({ ok: false, error: "Resume not found." }, { status: 404 });
	}

	const parsedText = resume.parsedText ?? "";
	const normalized = normalizeResumeText(parsedText);
	const detectedSections = detectResumeSections(normalized.lines);
	const profile = resume.profileJson as
		| {
				extraction?: {
					stats?: unknown;
				};
		  }
		| null;

	return NextResponse.json({
		ok: true,
		resumeId: resume.id,
		parsedMethod: resume.parsedMethod,
		parsedTextLength: resume.parsedTextLength ?? parsedText.length,
		lineCount: normalized.lines.length,
		firstLine: normalized.lines[0] ?? null,
		lastLine: normalized.lines.at(-1) ?? null,
		pageCount: null,
		parserWarnings: resume.parseWarningsJson ?? [],
		parsedTextPreview: parsedText.slice(0, 10_000),
		first100Lines: normalized.lines.slice(0, 100),
		lines: normalized.lines.slice(0, 300),
		detectedSections,
		profileJson: resume.profileJson,
		extractionStats: profile?.extraction?.stats ?? null,
	});
}
