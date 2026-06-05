# Scorecruit Local Development

Scorecruit is currently set up as a local-first Next.js App Router project with PostgreSQL, MinIO, Mailpit, Drizzle ORM, validation, private resume storage, mock resume analysis, audit logs, and usage events.

## Prerequisites

- Node.js LTS
- Docker Desktop or Docker in WSL
- npm

## Start Local Services

```bash
docker compose up -d
```

This starts:

- PostgreSQL: `localhost:5432`
- MinIO S3 API: `http://localhost:9000`
- MinIO console: `http://localhost:9001`
- Mailpit SMTP: `localhost:1025`
- Mailpit UI: `http://localhost:8025`

MinIO credentials:

```text
username: scorecruit
password: scorecruit_dev_password
```

## Install

```bash
npm install
```

## Environment

```bash
cp .env.example .env.local
```

The local default database URL is:

```text
postgres://scorecruit:scorecruit_dev_password@localhost:5432/scorecruit
```

## Database

```bash
npm run db:check
npm run db:generate
npm run db:migrate
```

## Repair Missing Local Columns

If upload fails with an error like `column "profile_review_status" of relation "resumes" does not exist`, the local Postgres schema is behind the app code.

Run:

```bash
npm run db:check
npm run db:migrate
```

If the local data can be deleted, reset the local services and re-apply migrations:

```bash
docker compose down -v
docker compose up -d
npm run db:migrate
```

Then open `/api/infra-check` and confirm the required `resumes` columns are present before uploading again.

## Run App

```bash
npm run dev
```

Open:

- `http://localhost:3000`
- `http://localhost:3000/dashboard`
- `http://localhost:3000/api/health`
- `http://localhost:3000/api/infra-check`
- `http://localhost:9001`
- `http://localhost:8025`

## Test Resume Uploads

Accepted user uploads are PDF, DOC, and DOCX only. The default local file size limit is 5 MB and can be changed with `RESUME_MAX_FILE_SIZE_MB`.

Use the dashboard to test PDF, DOC, and DOCX uploads. TXT files are intentionally rejected by the user-facing upload flow.

The app extracts text before running the local mock analyzer:

- PDF uses `pdfjs-dist` directly with workers disabled for the Next.js Node runtime.
- DOCX uses `mammoth`.
- DOC uses `word-extractor` as a best-effort local parser.

Mock analysis means the score is deterministic local logic based on extracted resume text. It does not call OpenAI and does not invent facts.

If a PDF is scanned or image-only, the parser may return no selectable text or very short text. The dashboard will show parsing warnings or a parsing failure instead of producing a fake score. In that case, export the resume as a text-based PDF or test with DOCX.

## Troubleshooting PDF Parsing

- Very short parsed text usually means the PDF is scanned, image-based, or has text encoded in a way the local parser cannot extract.
- Try uploading a DOCX version or a text-based PDF export.
- The local parser uses `pdfjs-dist/legacy/build/pdf.mjs` with `disableWorker: true`, so it does not load `pdf.worker.mjs` and does not rely on a fake worker.
- OCR for scanned PDFs can be added later, but it is intentionally not part of this local foundation yet.
- If parsing fails, the API returns `422 RESUME_PARSE_FAILED` and the dashboard keeps the score empty.
- Legacy DOC parsing is best-effort. A production document-processing backend may use a dedicated container with LibreOffice for DOC conversion and OCR.
- Tailored CV generation is local/mock for now. It reorders and selects from extracted profile facts only; it must not invent experience or missing skills.

## Tailored CV And Job Match

After a resume parses successfully, the dashboard shows a structured candidate profile card with contact completeness, skills, experience, education, certifications, and links. Paste a job description into the `Generate tailored CV` section and click the button.

The local flow will:

- Parse required and preferred JD skills from a controlled keyword list.
- Calculate job match, skill match, experience match, and keyword match scores.
- Show matched skills and missing required/preferred skills as gaps.
- Generate a tailored CV preview using only facts extracted from the uploaded resume.
- Store the generated resume locally and allow DOCX download.

DOCX export is available from the generated CV preview. The exported file uses the local structured content and does not call any cloud service.

Local mock generation means Scorecruit may reorder and rewrite presentation, but it must not invent jobs, employers, dates, skills, metrics, education, certifications, or experience. Always review before applying.

## Extraction Debugging

PDF text can extract successfully while still losing clean resume structure. If the Candidate Profile card looks weak, use the local debug tools:

- Open `/api/resumes/{resumeId}/debug` to inspect normalized lines, detected sections, profile JSON, and extraction stats.
- Run `npm run test:extractor` to test deterministic extraction against `test-data/sample-resume.txt`.
- If experience is zero but parsed text length is high, inspect the debug lines to see how PDF line breaks and headings were extracted.
- If education or certifications are missing, check whether those headings appear as standalone lines or are embedded in body text.
- Extraction is local and deterministic. It does not call OpenAI and will not invent missing resume facts.

## Local CSP

Next.js and React development mode need `unsafe-eval` for debugging and hot module reloading. Local development does not send the production CSP so the dashboard can run cleanly in the browser console.

Production keeps a stricter CSP and does not allow `unsafe-eval`.

## Reset Local Data

```bash
npm run local:reset
npm run db:migrate
```

## Full Local Acceptance Flow

Use this checklist after parser, database, or tailored CV changes:

1. Start Docker: `docker compose up -d`
2. Run DB migrations: `npm run db:migrate`
3. Run DB check: `npm run db:check`
4. Run build: `npm run build`
5. Run extractor test: `npm run test:extractor`
6. Start dev server: `npm run dev`
7. Run smoke test in another terminal: `npm run test:smoke`
8. Open `/dashboard`
9. Upload a PDF or DOCX resume
10. Confirm score appears and is capped while review is pending
11. Confirm candidate profile appears
12. Refresh the browser
13. Confirm recent resume still appears
14. Open the resume detail page
15. Review/edit profile and save
16. Confirm badge changes to Reviewed
17. Confirm score recalculates
18. Paste a job description
19. Generate tailored CV
20. Confirm match score appears
21. Confirm missing skills appear as gaps
22. Confirm tailored CV preview appears
23. Download DOCX

## Notes

- `AI_PROVIDER=mock` is the only supported AI provider in this local foundation.
- PDF, DOC, and DOCX parsing runs locally. Scanned PDFs still need OCR later.
- Turnstile is bypassed when `TURNSTILE_ENABLED=false`.
- Cloudflare scripts remain available as `cf:*`, but local development does not depend on Cloudflare.
