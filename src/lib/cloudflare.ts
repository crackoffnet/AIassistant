import { getCloudflareContext } from "@opennextjs/cloudflare";

import type { CloudflareEnv } from "@/types/cloudflare";

type CloudflareContext = {
	env?: Partial<CloudflareEnv>;
};

export function getRequestEnv(): Partial<CloudflareEnv> {
	try {
		return (getCloudflareContext() as CloudflareContext).env ?? {};
	} catch {
		return {};
	}
}

export function getEnvValue(key: keyof CloudflareEnv): string | undefined {
	const value = getRequestEnv()[key];

	if (typeof value === "string") {
		return value;
	}

	const fallback = process.env[key];
	return typeof fallback === "string" ? fallback : undefined;
}
