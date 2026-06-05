import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { ScoreCard, type ScoreResult } from "@/components/resume/score-card";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db/client";
import { generatedResumes, resumes, resumeScores } from "@/lib/db/schema";
import type { CandidateProfile } from "@/lib/resume/extract-profile";

type PageProps = {
	params: Promise<{ id: string }>;
};

function scoreFromRow(score: typeof resumeScores.$inferSelect | null, reviewStatus?: string): ScoreResult | null {
	if (!score) return null;
	const warnings = (score.scoreWarningsJson as string[] | null) ?? [];
	const reviewPending = reviewStatus === "extracted";
	const scoreCapReasons = reviewPending
		? Array.from(new Set(["Score capped until extracted profile is reviewed.", ...warnings]))
		: warnings;
	return {
		overallScore: reviewPending ? Math.min(score.overallScore, 90) : score.overallScore,
		atsScore: reviewPending ? Math.min(score.atsScore, 92) : score.atsScore,
		clarityScore: score.clarityScore,
		keywordScore: score.keywordScore,
		experienceScore: reviewPending ? Math.min(score.experienceScore, 92) : score.experienceScore,
		formattingScore: score.formattingScore,
		scoreLabel: score.scoreLabel as ScoreResult["scoreLabel"],
		scoreCapped: scoreCapReasons.length > 0,
		scoreCapReasons,
	};
}

export default async function ResumeDetailPage({ params }: PageProps) {
	const { id } = await params;
	const [resume] = await db.select().from(resumes).where(eq(resumes.id, id)).limit(1);
	if (!resume) notFound();

	const [score] = await db
		.select()
		.from(resumeScores)
		.where(eq(resumeScores.resumeId, id))
		.orderBy(desc(resumeScores.createdAt))
		.limit(1);
	const generated = await db
		.select()
		.from(generatedResumes)
		.where(eq(generatedResumes.sourceResumeId, id))
		.orderBy(desc(generatedResumes.createdAt))
		.limit(20);
	const profile = (resume.profileEditedJson ?? resume.profileJson) as CandidateProfile | null;
	const reviewStatus = resume.profileReviewStatus as CandidateProfile["profileReviewStatus"];

	return (
		<AppShell>
			<div className="space-y-6">
				<div className="flex flex-wrap items-start justify-between gap-3">
					<div>
						<p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#637569]">Resume detail</p>
						<h2 className="mt-2 text-3xl font-semibold text-[#17231d]">{resume.originalFilename}</h2>
						<p className="mt-2 text-sm text-[#637569]">Uploaded {resume.createdAt.toLocaleString()}</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<ButtonLink href="/dashboard" variant="secondary">Back to dashboard</ButtonLink>
						<ButtonLink href="/dashboard" variant="default">Review/edit profile</ButtonLink>
					</div>
				</div>

				<ScoreCard scores={scoreFromRow(score ?? null, reviewStatus)} />

				<Card>
					<CardHeader>
						<CardTitle>Parse metadata</CardTitle>
						<CardDescription>Stored local extraction details.</CardDescription>
					</CardHeader>
					<CardContent className="grid gap-3 md:grid-cols-4">
						<DetailMetric label="Status" value={resume.status} />
						<DetailMetric label="Method" value={resume.parsedMethod ?? "n/a"} />
						<DetailMetric label="Text length" value={String(resume.parsedTextLength ?? resume.parsedText?.length ?? 0)} />
						<DetailMetric label="Review" value={reviewStatus ?? "extracted"} />
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Candidate profile</CardTitle>
						<CardDescription>Facts available for matching and tailored CV generation.</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						<Badge className={reviewStatus === "reviewed" || reviewStatus === "edited" ? "border-[#b9dcc8] bg-[#effaf3]" : "border-[#efcf87] bg-[#fff9e8]"}>
							{reviewStatus === "reviewed" || reviewStatus === "edited" ? "Reviewed" : "Review pending"}
						</Badge>
						{profile ? (
							<div className="grid gap-4 lg:grid-cols-3">
								<Preview title="Contact" items={[profile.contact.name, profile.contact.email, profile.contact.phone, profile.contact.location].filter(Boolean) as string[]} />
								<Preview title="Top skills" items={profile.skills.slice(0, 12)} />
								<Preview title="Certifications" items={profile.certifications.slice(0, 8)} />
							</div>
						) : (
							<p className="text-sm text-[#637569]">No profile JSON stored for this resume.</p>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Generated tailored CVs</CardTitle>
						<CardDescription>Saved generated outputs for this resume.</CardDescription>
					</CardHeader>
					<CardContent>
						{generated.length ? (
							<div className="space-y-3">
								{generated.map((item) => (
									<div className="rounded-lg border border-[#dce6df] bg-white/70 p-4" key={item.id}>
										<p className="font-semibold text-[#17231d]">{item.generatedTitle}</p>
										<p className="mt-1 text-sm text-[#637569]">{item.targetCompany ?? "No company"} | {item.createdAt.toLocaleString()}</p>
										<ButtonLink className="mt-3" href={`/api/generated-resumes/${item.id}/download-docx`} size="sm" variant="secondary">
											Download DOCX
										</ButtonLink>
									</div>
								))}
							</div>
						) : (
							<p className="text-sm text-[#637569]">No tailored CVs generated yet.</p>
						)}
					</CardContent>
				</Card>
			</div>
		</AppShell>
	);
}

function DetailMetric({ label, value }: { label: string; value: string }) {
	return (
		<div className="rounded-lg border border-[#dce6df] bg-white/70 p-4">
			<p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#718078]">{label}</p>
			<p className="mt-2 font-semibold text-[#17231d]">{value}</p>
		</div>
	);
}

function Preview({ items, title }: { items: string[]; title: string }) {
	return (
		<div className="rounded-lg border border-[#dce6df] bg-white/70 p-4">
			<p className="mb-2 text-sm font-semibold text-[#17231d]">{title}</p>
			{items.length ? (
				<ul className="space-y-1 text-sm text-[#637569]">
					{items.map((item) => <li key={item}>{item}</li>)}
				</ul>
			) : (
				<p className="text-sm text-[#718078]">None stored.</p>
			)}
		</div>
	);
}
