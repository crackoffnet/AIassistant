import type { NextConfig } from "next";

const basicSecurityHeaders = [
	{
		key: "X-DNS-Prefetch-Control",
		value: "on",
	},
	{
		key: "X-Frame-Options",
		value: "DENY",
	},
	{
		key: "X-Content-Type-Options",
		value: "nosniff",
	},
	{
		key: "Referrer-Policy",
		value: "strict-origin-when-cross-origin",
	},
	{
		key: "Permissions-Policy",
		value: "camera=(), microphone=(), geolocation=()",
	},
];

const productionCspHeader = {
	key: "Content-Security-Policy",
	value: [
		"default-src 'self'",
		"script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
		"style-src 'self' 'unsafe-inline'",
		"img-src 'self' data: blob:",
		"font-src 'self'",
		"connect-src 'self' https://*.neon.tech https://challenges.cloudflare.com",
		"frame-src https://challenges.cloudflare.com",
		"object-src 'none'",
		"base-uri 'self'",
		"form-action 'self'",
		"frame-ancestors 'none'",
	].join("; "),
};

const isLocalDevelopment = process.env.NODE_ENV !== "production" || process.env.APP_ENV === "local";

const securityHeaders = [
	...basicSecurityHeaders,
	// Next.js/React development uses eval for debugging and HMR. Do not send CSP locally so dev
	// stays usable; production keeps a stricter CSP and does not allow unsafe-eval.
	...(isLocalDevelopment ? [] : [productionCspHeader]),
];

const nextConfig: NextConfig = {
	serverExternalPackages: ["pdfjs-dist"],
	async headers() {
		return [
			{
				source: "/(.*)",
				headers: securityHeaders,
			},
		];
	},
};

export default nextConfig;
