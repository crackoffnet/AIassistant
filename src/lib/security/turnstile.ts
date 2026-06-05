export async function verifyTurnstileToken(token: string | null, ip?: string) {
	if (process.env.TURNSTILE_ENABLED !== "true") {
		return { ok: true, skipped: true };
	}

	const secret = process.env.TURNSTILE_SECRET_KEY;
	if (!secret || !token) {
		return { ok: false, skipped: false };
	}

	const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({
			secret,
			response: token,
			remoteip: ip,
		}),
	});

	const result = (await response.json()) as { success?: boolean };
	return { ok: Boolean(result.success), skipped: false };
}
