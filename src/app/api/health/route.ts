import { NextResponse } from "next/server";

import { getEnvValue } from "@/lib/cloudflare";

export async function GET() {
	return NextResponse.json({
		ok: true,
		app: getEnvValue("APP_NAME") ?? "Scorecruit",
		env: getEnvValue("APP_ENV") ?? "dev",
		timestamp: new Date().toISOString(),
	});
}
