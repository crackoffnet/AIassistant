import { NextResponse, type NextRequest } from "next/server";

import { writeAuditLogPlaceholder } from "@/lib/audit";
import { getAuthUserPlaceholder } from "@/lib/auth";
import { getRequestEnv } from "@/lib/cloudflare";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyTurnstilePlaceholder } from "@/lib/turnstile";
import { resumeUploadMetadataSchema, validateResumeFile } from "@/lib/validation/resume";

export async function POST(request: NextRequest) {
	const user = getAuthUserPlaceholder(request);

	if (!user) {
		return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
	}

	const rateLimit = checkRateLimit({
		key: `resume-upload:${user.id}`,
		limit: 5,
		windowMs: 60_000,
	});

	if (!rateLimit.ok) {
		return NextResponse.json({ ok: false, error: "Too many upload attempts." }, { status: 429 });
	}

	const formData = await request.formData();
	const metadata = resumeUploadMetadataSchema.safeParse({
		targetTitle: formData.get("targetTitle") ?? undefined,
		turnstileToken: formData.get("turnstileToken") ?? request.headers.get("cf-turnstile-response") ?? undefined,
	});

	if (!metadata.success) {
		return NextResponse.json({ ok: false, error: "Invalid upload metadata." }, { status: 400 });
	}

	const turnstile = await verifyTurnstilePlaceholder(metadata.data.turnstileToken ?? null);

	if (!turnstile.ok) {
		return NextResponse.json({ ok: false, error: "Turnstile verification failed." }, { status: 403 });
	}

	const file = formData.get("resume");

	if (!(file instanceof File)) {
		return NextResponse.json({ ok: false, error: "Resume file is required." }, { status: 400 });
	}

	const fileError = validateResumeFile(file);

	if (fileError) {
		return NextResponse.json({ ok: false, error: fileError }, { status: 400 });
	}

	const env = getRequestEnv();

	if (!env.RESUME_BUCKET) {
		return NextResponse.json({ ok: false, error: "Resume storage is not configured." }, { status: 503 });
	}

	const r2Key = `users/${user.id}/resumes/${crypto.randomUUID()}-${file.name}`;

	await writeAuditLogPlaceholder({
		action: "resume.upload.validated",
		userId: user.id,
		metadata: {
			contentType: file.type,
			sizeBytes: file.size,
			storage: "r2",
		},
	});

	return NextResponse.json(
		{
			ok: true,
			status: "validated",
			storage: {
				binding: "RESUME_BUCKET",
				r2Key,
				writeDeferred: true,
			},
			turnstile: {
				placeholder: true,
				skipped: turnstile.skipped,
			},
		},
		{ status: 202 },
	);
}
