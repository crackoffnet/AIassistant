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

	return NextResponse.json({
		ok: true,
		app: env.APP_NAME ?? process.env.APP_NAME ?? "Scorecruit",
		env: env.APP_ENV ?? process.env.APP_ENV ?? "dev",
		timestamp: new Date().toISOString(),
	});
}
