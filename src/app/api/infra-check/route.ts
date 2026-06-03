import { NextResponse } from "next/server";

import { getEnvValue, getRequestEnv } from "@/lib/cloudflare";

export async function GET() {
	const env = getRequestEnv();
	const checks = {
		databaseUrlConfigured: Boolean(getEnvValue("DATABASE_URL")),
		r2Binding: Boolean(env.RESUME_BUCKET),
		turnstileConfigured: Boolean(getEnvValue("TURNSTILE_SITEKEY")),
	};

	return NextResponse.json({
		ok: Object.values(checks).every(Boolean),
		checks,
		timestamp: new Date().toISOString(),
	});
}
