import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";
import type { CloudflareEnv } from "@/types/cloudflare";

type CloudflareContext = {
	env?: Partial<CloudflareEnv>;
};

function getEnv(): Partial<CloudflareEnv> {
	try {
		return (getCloudflareContext() as CloudflareContext).env ?? {};
	} catch {
		return {};
	}
}

export async function GET() {
	const env = getEnv();
	const checks = {
		dbBinding: Boolean(env.DB),
		r2Binding: Boolean(env.RESUME_BUCKET),
		turnstileConfigured: Boolean(env.TURNSTILE_SITEKEY ?? process.env.TURNSTILE_SITEKEY),
	};

	return NextResponse.json({
		ok: Object.values(checks).every(Boolean),
		checks,
		timestamp: new Date().toISOString(),
	});
}
