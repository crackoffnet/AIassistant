type RateLimitOptions = {
	key: string;
	limit: number;
	windowMs: number;
};

const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit({ key, limit, windowMs }: RateLimitOptions) {
	if (process.env.RATE_LIMIT_ENABLED === "false") {
		return { ok: true, remaining: limit, resetAt: Date.now() + windowMs };
	}

	const now = Date.now();
	const bucket = buckets.get(key);

	if (!bucket || bucket.resetAt <= now) {
		const resetAt = now + windowMs;
		buckets.set(key, { count: 1, resetAt });
		return { ok: true, remaining: limit - 1, resetAt };
	}

	bucket.count += 1;
	return {
		ok: bucket.count <= limit,
		remaining: Math.max(0, limit - bucket.count),
		resetAt: bucket.resetAt,
	};
}

// Local-only memory limiter. Replace with Cloudflare, Upstash, or durable storage before multi-instance production.
