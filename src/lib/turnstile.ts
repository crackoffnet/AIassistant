import { getEnvValue } from "@/lib/cloudflare";

const TEST_SECRET_KEY = "1x0000000000000000000000000000000AA";

export async function verifyTurnstilePlaceholder(token: string | null) {
	const secretKey = getEnvValue("TURNSTILE_SECRET_KEY");

	if (!secretKey || secretKey === TEST_SECRET_KEY) {
		return { ok: true, skipped: true };
	}

	if (!token) {
		return { ok: false, skipped: false };
	}

	return { ok: true, skipped: false };
}
