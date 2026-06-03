# Scorecruit Infrastructure

## Local Install

```bash
npm install
```

## Local Dev

```bash
npm run dev
```

## Cloudflare Preview

```bash
npm run preview
```

## Login

```bash
npx wrangler login
```

## Create D1

```bash
npx wrangler d1 create scorecruit-dev-db
```

After creation, copy the returned `database_id` into `wrangler.jsonc`.

## Run D1 Migration Local

```bash
npx wrangler d1 execute scorecruit-dev-db --local --file=./migrations/0001_init.sql
```

## Run D1 Migration Remote

```bash
npx wrangler d1 execute scorecruit-dev-db --remote --file=./migrations/0001_init.sql
```

## Create R2

```bash
npx wrangler r2 bucket create scorecruit-dev-resumes
```

## Deploy

```bash
npm run deploy
```

## Set Production Secrets Later

```bash
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put TURNSTILE_SECRET_KEY
```

## Turnstile

For local and dev, use Cloudflare Turnstile test keys. Real `scorecruit.com` Turnstile keys will be created after the domain is connected.

## Custom Domain Later

Buy or connect `scorecruit.com` to Cloudflare, then add a route or custom domain for the Worker after the first successful deploy.
