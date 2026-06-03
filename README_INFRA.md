# Scorecruit Infrastructure

Scorecruit is configured as a Next.js App Router SaaS foundation deployed to Cloudflare Workers through OpenNext, with Neon Postgres as the primary database, Drizzle ORM for schema/migrations, and Cloudflare R2 for private resume storage.

## Local Install

```bash
npm install
```

## Local Dev

```bash
npm run dev
```

## Environment Files

Copy the templates and replace placeholders locally. Do not commit real secrets.

```bash
cp .env.example .env.local
cp .dev.vars.example .dev.vars
```

## Neon Database

Create a Neon project, copy the pooled Postgres connection string, and set it locally:

```bash
DATABASE_URL=postgresql://replace_later
```

For Cloudflare deployments, store the real value as a secret:

```bash
npx wrangler secret put DATABASE_URL
```

## Drizzle Migration

Generate SQL from the Drizzle schema:

```bash
npm run db:generate
```

Apply migrations to Neon:

```bash
npm run db:migrate
```

Schema source:

```bash
src/db/schema.ts
```

## R2 Bucket

Create the private resume bucket:

```bash
npx wrangler r2 bucket create scorecruit-dev-resumes
```

The Worker binding is `RESUME_BUCKET` in `wrangler.jsonc`.

## Cloudflare Preview

```bash
npm run preview
```

## Cloudflare Deploy

Login first:

```bash
npx wrangler login
```

Deploy with OpenNext:

```bash
npm run deploy
```

## Turnstile Later

Local/dev placeholders use Cloudflare Turnstile test keys:

```bash
TURNSTILE_SITEKEY=1x00000000000000000000AA
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
```

After `scorecruit.com` is connected to Cloudflare, create real Turnstile keys and store the secret with:

```bash
npx wrangler secret put TURNSTILE_SECRET_KEY
```

## Production Secrets Later

```bash
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put RESEND_API_KEY
```

## Health Checks

```bash
/api/health
/api/infra-check
```

## Upload Placeholder

The placeholder endpoint is:

```bash
/api/upload/resume
```

It currently validates auth placeholder headers/cookies, Turnstile placeholder state, file type, file size, and R2 binding availability. It does not store resume files or write database records yet.
