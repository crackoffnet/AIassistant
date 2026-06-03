type RateLimitEntry = {
	count: number;
	resetAt: number;
};

type RateLimitOptions = {
	key: string;
	limit: number;
	windowMs: number;
};

const memoryStore = new Map<string, RateLimitEntry>();

export function checkRateLimit({ key, limit, windowMs }: RateLimitOptions) {
	const now = Date.now();
	const current = memoryStore.get(key);

	if (!current || current.resetAt <= now) {
		memoryStore.set(key, { count: 1, resetAt: now + windowMs });
		return { ok: true, remaining: limit - 1, resetAt: now + windowMs };
	}

	if (current.count >= limit) {
		return { ok: false, remaining: 0, resetAt: current.resetAt };
	}

	current.count += 1;
	return { ok: true, remaining: limit - current.count, resetAt: current.resetAt };
}
