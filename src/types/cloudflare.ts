export interface CloudflareEnv {
	APP_ENV: string;
	APP_NAME: string;
	PUBLIC_APP_URL: string;
	DATABASE_URL: string;
	TURNSTILE_SITEKEY: string;
	TURNSTILE_SECRET_KEY?: string;
	OPENAI_API_KEY?: string;
	STRIPE_SECRET_KEY?: string;
	RESEND_API_KEY?: string;
	RESUME_BUCKET: R2Bucket;
}
