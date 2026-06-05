"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, BriefcaseBusiness, Clock, Copy, Download, FileSearch, ShieldCheck } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { RecommendationsList } from "@/components/resume/recommendations-list";
import { ResumeUploadCard } from "@/components/resume/resume-upload-card";
import { ScoreCard, type ScoreResult } from "@/components/resume/score-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { apiFetchJson } from "@/lib/http/client";

type CandidateProfile = {
	profileReviewStatus?: "extracted" | "reviewed" | "edited";
	contact: Record<string, string | undefined>;
	summary?: string;
	skills: string[];
	skillSignals?: Array<{
		name: string;
		source: "skills_section" | "experience" | "summary" | "full_text_dictionary";
		confidence: "high" | "medium" | "low";
		occurrences: number;
	}>;
	impactHighlights?: string[];
	experience: Array<{ title?: string; company?: string; location?: string; startDate?: string; endDate?: string; bullets: string[] }>;
	education: Array<{ school?: string; degree?: string; field?: string; year?: string }>;
	certifications: string[];
	languages?: string[];
	projects?: Array<{ name?: string; description?: string; bullets: string[] }>;
	links: string[];
	extraction?: {
		detectedSections: Array<{ name: string; label?: string; startLine: number; endLine: number; lineCount: number }>;
		warnings: string[];
		confidence: number;
		confidenceLabel?: string;
		validation?: {
			warnings: string[];
			errors: string[];
			confidenceCap?: number;
			fieldIssues: Record<string, string[] | undefined>;
		};
		stats: {
			lineCount: number;
			experienceBulletCount: number;
			impactHighlightsCount?: number;
		};
	};
};

type UploadState = {
	resumeId: string;
	scoreId: string;
	parse: {
		method: "pdf" | "docx" | "doc";
		textLength: number;
		lineCount?: number;
		pages?: number;
		warnings: string[];
	};
	profile?: CandidateProfile;
	profileReviewStatus?: "extracted" | "reviewed" | "edited";
	scores: ScoreResult;
	recommendations: string[];
	strengths: string[];
	issues: string[];
} | null;

type RecentResume = {
	id: string;
	originalFilename: string;
	createdAt: string;
	status: string;
	overallScore: number | null;
	profileReviewStatus: "extracted" | "reviewed" | "edited";
};

type MatchScore = {
	overallMatchScore: number;
	skillMatchScore: number;
	experienceMatchScore: number;
	keywordMatchScore: number;
	matchedSkills: string[];
	missingRequiredSkills: string[];
	missingPreferredSkills: string[];
	matchReasons: string[];
	risks: string[];
};

type TailoredResult = {
	generatedResumeId: string;
	markdown: string;
	warnings: string[];
	match: MatchScore;
	matchedSkills: string[];
	missingRequiredSkills: string[];
	missingPreferredSkills: string[];
} | null;

type ParseError = {
	code?: string;
	message?: string;
	details?: string;
	error?: string;
	suggestions?: string[];
} | null;

type DebugData = {
	ok?: boolean;
	lineCount: number;
	firstLine?: string | null;
	lastLine?: string | null;
	pageCount?: number | null;
	parserWarnings?: string[];
	first100Lines?: string[];
	lines: string[];
	detectedSections: Array<{ name: string; startLine: number; endLine: number; lineCount: number }>;
	parsedTextPreview: string;
};

export default function DashboardPage() {
	const [result, setResult] = useState<UploadState>(null);
	const [parseError, setParseError] = useState<ParseError>(null);
	const [jobDescription, setJobDescription] = useState("");
	const [tailoredCv, setTailoredCv] = useState<TailoredResult>(null);
	const [tailorError, setTailorError] = useState<string | null>(null);
	const [isTailoring, setIsTailoring] = useState(false);
	const [copyState, setCopyState] = useState("Copy CV text");
	const [debugData, setDebugData] = useState<DebugData | null>(null);
	const [showDebug, setShowDebug] = useState(false);
	const [recentResumes, setRecentResumes] = useState<RecentResume[]>([]);

	async function loadRecentResumes() {
		try {
			const payload = await apiFetchJson<{ ok: boolean; resumes: RecentResume[] }>("/api/resumes");
			setRecentResumes(payload.resumes ?? []);
		} catch (error) {
			if (process.env.NODE_ENV !== "production") console.warn(error);
		}
	}

	useEffect(() => {
		void loadRecentResumes();
	}, []);

	async function handleTailor() {
		if (!result) {
			return;
		}

		setIsTailoring(true);
		setTailorError(null);
		setTailoredCv(null);

		try {
			const payload = await apiFetchJson<TailoredResult & { ok?: boolean; error?: string }>(`/api/resumes/${result.resumeId}/tailor`, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ jobDescription }),
			});

			if (!payload?.ok || !payload.markdown || !payload.match) {
				throw new Error(payload?.error ?? "Tailored CV generation failed.");
			}

			setTailoredCv(payload);
		} catch (error) {
			setTailorError(error instanceof Error ? error.message : "Tailored CV generation failed.");
		} finally {
			setIsTailoring(false);
		}
	}

	async function copyCv() {
		if (!tailoredCv?.markdown) {
			return;
		}
		await navigator.clipboard.writeText(tailoredCv.markdown);
		setCopyState("Copied");
		window.setTimeout(() => setCopyState("Copy CV text"), 1500);
	}

	return (
		<AppShell>
			<div className="space-y-6">
				<section className="grid gap-5 xl:grid-cols-[420px_1fr]">
					<ResumeUploadCard
						onFailure={(error) => {
							setResult(null);
							setTailoredCv(null);
							setDebugData(null);
							setParseError(error);
						}}
						onResult={(uploadResult) => {
							setParseError(null);
							setTailoredCv(null);
							setDebugData(null);
							setResult(uploadResult as UploadState);
							void loadRecentResumes();
						}}
					/>
					<ScoreCard scores={displayScores(result?.scores ?? null, result?.profile?.profileReviewStatus ?? result?.profileReviewStatus)} />
				</section>

				{parseError ? <ParseErrorCard error={parseError} /> : null}
				{result ? <ParseSummary parse={result.parse} /> : null}
				{result?.profile ? (
					<CandidateProfileCard
						debugData={debugData}
						onToggleDebug={async () => {
							if (!result) return;
							if (!debugData) {
								const payload = await apiFetchJson<DebugData>(`/api/resumes/${result.resumeId}/debug`);
								if (payload.ok) {
									setDebugData(payload);
								}
							}
							setShowDebug((value) => !value);
						}}
						onProfileSaved={(profile, scores) => {
							setResult((current) =>
								current
									? {
											...current,
											profile,
											profileReviewStatus: profile.profileReviewStatus,
											scores: scores ?? current.scores,
										}
									: current,
							);
							void loadRecentResumes();
						}}
						profile={result.profile}
						resumeId={result.resumeId}
						showDebug={showDebug}
					/>
				) : null}
				{result ? (
					<TailoredCvCard
						copyState={copyState}
						error={tailorError}
						extractionConfidence={result.profile?.extraction?.confidence ?? 0}
						extractionWarnings={result.profile?.extraction?.warnings ?? []}
						profileReviewStatus={result.profile?.profileReviewStatus ?? result.profileReviewStatus ?? "extracted"}
						isLoading={isTailoring}
						jobDescription={jobDescription}
						onChange={setJobDescription}
						onCopy={copyCv}
						onGenerate={handleTailor}
						result={tailoredCv}
					/>
				) : null}

				<RecommendationsList
					recommendations={result?.recommendations ?? []}
					strengths={result?.strengths ?? []}
					issues={result?.issues ?? []}
				/>

				<section className="grid gap-5 lg:grid-cols-3">
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Clock className="h-5 w-5 text-[#0f766e]" />
								Recent resumes
							</CardTitle>
							<CardDescription>Saved locally in Postgres</CardDescription>
						</CardHeader>
						<CardContent>
							{recentResumes.length ? (
								<div className="space-y-3">
									{recentResumes.slice(0, 6).map((resume) => (
										<Link
											className="block rounded-lg border border-[#dce6df] bg-white/70 p-3 text-sm transition hover:border-[#9fc6b2]"
											href={`/resumes/${resume.id}`}
											key={resume.id}
										>
											<p className="font-semibold text-[#17231d]">{resume.originalFilename}</p>
											<p className="mt-1 text-[#637569]">
												{resume.overallScore === null ? "No score" : `Score ${resume.overallScore}`} | {resume.profileReviewStatus}
											</p>
										</Link>
									))}
								</div>
							) : (
								<EmptyState text="Upload a resume to populate this area." />
							)}
						</CardContent>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<BriefcaseBusiness className="h-5 w-5 text-[#0f766e]" />
								Job match preview
							</CardTitle>
							<CardDescription>Generated after a JD is pasted</CardDescription>
						</CardHeader>
						<CardContent>
							{tailoredCv ? <MatchPanel match={tailoredCv.match} compact /> : <EmptyState text="Generate a tailored CV to see match scoring." />}
						</CardContent>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<ShieldCheck className="h-5 w-5 text-[#0f766e]" />
								Local safeguards
							</CardTitle>
							<CardDescription>Production-minded defaults</CardDescription>
						</CardHeader>
						<CardContent className="space-y-3">
							<Badge>Private uploads</Badge>
							<Badge>No invented facts</Badge>
							<Badge>Local mock AI</Badge>
							<Badge>DOCX export</Badge>
						</CardContent>
					</Card>
				</section>
			</div>
		</AppShell>
	);
}

function CandidateProfileCard({
	debugData,
	onProfileSaved,
	onToggleDebug,
	profile,
	resumeId,
	showDebug,
}: {
	debugData: {
		ok?: boolean;
		lineCount: number;
		firstLine?: string | null;
		lastLine?: string | null;
		pageCount?: number | null;
		parserWarnings?: string[];
		first100Lines?: string[];
		lines: string[];
		detectedSections: Array<{ name: string; startLine: number; endLine: number; lineCount: number }>;
		parsedTextPreview: string;
	} | null;
	onProfileSaved: (profile: CandidateProfile, scores?: ScoreResult) => void;
	onToggleDebug: () => void;
	profile: CandidateProfile;
	resumeId: string;
	showDebug: boolean;
}) {
	const [showAllSkills, setShowAllSkills] = useState(false);
	const [showAllBullets, setShowAllBullets] = useState(false);
	const [showAllCertifications, setShowAllCertifications] = useState(false);
	const [isReviewing, setIsReviewing] = useState(false);
	const [draftProfile, setDraftProfile] = useState<CandidateProfile>(profile);
	const [reviewError, setReviewError] = useState<string | null>(null);
	const [isSavingReview, setIsSavingReview] = useState(false);
	const profileReviewed = profile.profileReviewStatus === "reviewed" || profile.profileReviewStatus === "edited";
	const coreContactScore = coreContactFields(profile).filter((item) => item.found).length;
	const optionalLinks = [
		{ label: "LinkedIn", found: Boolean(profile.contact.linkedin) },
		{ label: "GitHub", found: Boolean(profile.contact.github) },
		{ label: "Website", found: Boolean(profile.contact.website) },
	];
	const bulletCount = profile.experience.reduce((count, item) => count + item.bullets.length, 0);
	const confidence = profile.extraction?.confidence ?? 0;
	const confidenceLabel = profile.extraction?.confidenceLabel ?? confidenceLabelFor(confidence);
	const confirmedSkillSignals = (profile.skillSignals ?? profile.skills.map((skill) => ({ name: skill, confidence: "high" as const, source: "skills_section" as const, occurrences: 1 })))
		.filter((skill) => skill.confidence !== "low");
	const lowConfidenceSkillSignals = (profile.skillSignals ?? []).filter((skill) => skill.confidence === "low");
	const skillsToShow = showAllSkills ? profile.skillSignals ?? [] : confirmedSkillSignals.slice(0, 20);
	const experienceItems = [...(profile.impactHighlights ?? []), ...profile.experience.flatMap((item) => item.bullets)];
	const experienceToShow = showAllBullets ? experienceItems : experienceItems.slice(0, 7);
	const certificationsToShow = showAllCertifications ? profile.certifications : profile.certifications.slice(0, 8);

	function beginReview() {
		setDraftProfile(profile);
		setReviewError(null);
		setIsReviewing(true);
	}

	async function saveProfile(status: "reviewed" | "edited") {
		setIsSavingReview(true);
		setReviewError(null);

		try {
			const normalizedProfile = normalizeEditableProfile(draftProfile, status);
			const payload = await apiFetchJson<{ ok?: boolean; error?: string; profile?: CandidateProfile; scores?: ScoreResult }>(`/api/resumes/${resumeId}/profile`, {
				method: "PUT",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ profile: normalizedProfile, status }),
			});
			if (!payload.ok || !payload.profile) {
				throw new Error(payload.error ?? "Profile review save failed.");
			}
			onProfileSaved(payload.profile, payload.scores);
			setDraftProfile(payload.profile);
			setIsReviewing(false);
		} catch (error) {
			setReviewError(error instanceof Error ? error.message : "Profile review save failed.");
		} finally {
			setIsSavingReview(false);
		}
	}

	return (
		<Card>
			<CardHeader>
				<div className="flex flex-wrap items-start justify-between gap-3">
					<div>
						<CardTitle>Candidate profile</CardTitle>
						<CardDescription>Structured local extraction from the uploaded resume.</CardDescription>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<Badge className={profileReviewed ? "border-[#b9dcc8] bg-[#effaf3]" : "border-[#efcf87] bg-[#fff9e8]"}>
							{profileReviewed ? "Profile reviewed" : "Review pending"}
						</Badge>
						<Button onClick={beginReview} size="sm" type="button" variant="secondary">
							Review profile
						</Button>
					</div>
				</div>
			</CardHeader>
			<CardContent className="space-y-5">
				{isReviewing ? (
					<ProfileReviewEditor
						error={reviewError}
						isSaving={isSavingReview}
						onCancel={() => {
							setIsReviewing(false);
							setReviewError(null);
							setDraftProfile(profile);
						}}
						onChange={setDraftProfile}
						onSaveEdited={() => saveProfile("edited")}
						onSaveReviewed={() => saveProfile("reviewed")}
						profile={draftProfile}
					/>
				) : null}
				<div className="grid gap-3 md:grid-cols-3">
					<Metric label="Extraction confidence" sublabel={confidenceLabel} value={`${confidence}%`} />
					<Metric label="Core contact" value={`${coreContactScore}/4`} />
					<Metric label="Experience bullets" value={String(profile.extraction?.stats.experienceBulletCount ?? bulletCount)} />
					<Metric label="Education entries" value={String(profile.education.length)} />
					<Metric label="Certifications" value={String(profile.certifications.length)} />
					<Metric label="Links found" value={String(profile.links.length)} />
					<Metric label="Skills found" value={String(profile.skills.length)} />
					<Metric label="Extracted lines" value={String(profile.extraction?.stats.lineCount ?? 0)} />
				</div>
				{profile.extraction?.warnings.length ? (
					<div className="rounded-md border border-[#efc86f] bg-[#fff9e8] p-3 text-sm text-[#7b5310]">
						{profile.extraction.warnings.map((warning) => (
							<p key={warning}>{warning}</p>
						))}
					</div>
				) : null}
				<div>
					<p className="mb-2 text-sm font-semibold text-[#17231d]">Detected sections</p>
					<div className="flex flex-wrap gap-2">
						{profile.extraction?.detectedSections.length ? (
							sectionBadges(profile.extraction.detectedSections).map((label) => <Badge key={label}>{label}</Badge>)
						) : (
							<span className="text-sm text-[#718078]">No clear sections detected.</span>
						)}
					</div>
				</div>
				<div>
					<p className="mb-2 text-sm font-semibold text-[#17231d]">Contact fields</p>
					<div className="flex flex-wrap gap-2">
						{coreContactFields(profile).map((field) => (
							<Badge className={field.found ? "border-[#b9dcc8] bg-[#effaf3]" : "border-[#efcf87] bg-[#fff9e8]"} key={field.label}>
								{field.label}: {field.found ? "found" : "missing"}
							</Badge>
						))}
					</div>
					<p className="mb-2 mt-3 text-sm font-semibold text-[#17231d]">Optional links</p>
					<div className="flex flex-wrap gap-2">
						{optionalLinks.map((field) => (
							<Badge className={field.found ? "border-[#b9dcc8] bg-[#effaf3]" : "border-[#dce6df] bg-white/70"} key={field.label}>
								{field.label}: {field.found ? "found" : "missing"}
							</Badge>
						))}
					</div>
				</div>
				<div>
					<p className="mb-2 text-sm font-semibold text-[#17231d]">Top confirmed skills</p>
					<div className="flex flex-wrap gap-2">
						{skillsToShow.map((skill) => (
							<Badge key={skill.name}>
								{skill.name}
								<span className="ml-1 text-xs opacity-70">({skill.confidence})</span>
							</Badge>
						))}
					</div>
					{lowConfidenceSkillSignals.length ? (
						<p className="mt-2 text-xs text-[#718078]">
							{lowConfidenceSkillSignals.length} low-confidence skills are hidden until you choose View all.
						</p>
					) : null}
					{(profile.skillSignals?.length ?? profile.skills.length) > 20 ? (
						<Button className="mt-3" onClick={() => setShowAllSkills((value) => !value)} size="sm" type="button" variant="ghost">
							{showAllSkills ? "Show confirmed skills" : `View all skills (${profile.skillSignals?.length ?? profile.skills.length})`}
						</Button>
					) : null}
				</div>
				<div className="grid gap-4 lg:grid-cols-3">
					<PreviewList
						action={
							experienceItems.length > 7 ? (
								<Button onClick={() => setShowAllBullets((value) => !value)} size="sm" type="button" variant="ghost">
									{showAllBullets ? "Show fewer" : "View more"}
								</Button>
							) : null
						}
						title="Experience bullets"
						items={experienceToShow}
					/>
					<EducationPreview items={profile.education.slice(0, 5)} />
					<PreviewList
						action={
							profile.certifications.length > 8 ? (
								<Button onClick={() => setShowAllCertifications((value) => !value)} size="sm" type="button" variant="ghost">
									{showAllCertifications ? "Show fewer" : "View more"}
								</Button>
							) : null
						}
						title="Certifications"
						items={certificationsToShow}
					/>
				</div>
				<Button onClick={onToggleDebug} type="button" variant="secondary">
					{showDebug ? "Hide extracted lines" : "View extracted lines"}
				</Button>
				{showDebug && debugData ? (
					<div className="grid gap-4 lg:grid-cols-2">
						<div className="rounded-lg border border-[#dce6df] bg-white/70 p-4">
							<p className="mb-2 text-sm font-semibold text-[#17231d]">Detected sections</p>
							<pre className="max-h-72 overflow-auto whitespace-pre-wrap text-xs text-[#4f6256]">
								{JSON.stringify(debugData.detectedSections, null, 2)}
							</pre>
						</div>
						<div className="rounded-lg border border-[#dce6df] bg-white/70 p-4">
							<p className="mb-2 text-sm font-semibold text-[#17231d]">Normalized lines</p>
							<p className="mb-2 text-xs text-[#718078]">
								Line count: {debugData.lineCount} | First: {debugData.firstLine ?? "n/a"} | Last: {debugData.lastLine ?? "n/a"}
							</p>
							<pre className="max-h-72 overflow-auto whitespace-pre-wrap text-xs text-[#4f6256]">
								{(debugData.first100Lines ?? debugData.lines).map((line, index) => `${index}: ${line}`).join("\n")}
							</pre>
						</div>
					</div>
				) : null}
			</CardContent>
		</Card>
	);
}

function displayScores(scores: ScoreResult | null, reviewStatus?: "extracted" | "reviewed" | "edited") {
	if (!scores || reviewStatus !== "extracted") {
		return scores;
	}

	const scoreCapReasons = Array.from(new Set(["Score capped until extracted profile is reviewed.", ...(scores.scoreCapReasons ?? [])]));
	return {
		...scores,
		overallScore: Math.min(scores.overallScore, 90),
		atsScore: Math.min(scores.atsScore, 92),
		keywordScore: Math.min(scores.keywordScore, 95),
		experienceScore: Math.min(scores.experienceScore, 92),
		scoreCapped: true,
		scoreCapReasons,
	};
}

function confidenceLabelFor(confidence: number) {
	if (confidence >= 90) return "Strong extraction";
	if (confidence >= 70) return "Good, review recommended";
	if (confidence >= 50) return "Partial extraction";
	return "Low confidence";
}

function friendlySectionName(name: string) {
	return name
		.replace(/[_-]+/g, " ")
		.replace(/\s+/g, " ")
		.trim()
		.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function sectionBadges(sections: NonNullable<CandidateProfile["extraction"]>["detectedSections"]) {
	const labels = sections.map((section) => section.label || friendlySectionName(section.name));
	const counts = new Map<string, number>();
	const output: string[] = [];

	for (const label of labels) {
		const normalized = label.toLowerCase();
		const nextCount = (counts.get(normalized) ?? 0) + 1;
		counts.set(normalized, nextCount);
		if (nextCount === 1) {
			output.push(label);
		}
	}

	return output.map((label) => {
		const count = counts.get(label.toLowerCase()) ?? 1;
		return count > 1 ? `${label} (${count} sections)` : label;
	});
}

function PreviewList({ action, items, title }: { action?: ReactNode; items: string[]; title: string }) {
	return (
		<div className="rounded-lg border border-[#dce6df] bg-white/70 p-4">
			<div className="mb-2 flex items-center justify-between gap-2">
				<p className="text-sm font-semibold text-[#17231d]">{title}</p>
				{action}
			</div>
			{items.length ? (
				<ul className="space-y-2 text-sm text-[#5b6d63]">
					{items.map((item) => (
						<li key={item}>{item}</li>
					))}
				</ul>
			) : (
				<p className="text-sm text-[#718078]">None detected.</p>
			)}
		</div>
	);
}

function EducationPreview({ items }: { items: CandidateProfile["education"] }) {
	return (
		<div className="rounded-lg border border-[#dce6df] bg-white/70 p-4">
			<p className="mb-2 text-sm font-semibold text-[#17231d]">Education</p>
			{items.length ? (
				<ul className="space-y-3 text-sm text-[#5b6d63]">
					{items.map((item) => (
						<li key={[item.degree, item.field, item.school, item.year].filter(Boolean).join("-")}>
							{item.degree ? <p className="font-semibold text-[#17231d]">{item.degree}</p> : null}
							{item.field ? <p>{item.field}</p> : null}
							{item.school ? <p>{item.school}</p> : null}
							{item.year ? <p>{item.year}</p> : null}
						</li>
					))}
				</ul>
			) : (
				<p className="text-sm text-[#718078]">None detected.</p>
			)}
		</div>
	);
}

function ProfileReviewEditor({
	error,
	isSaving,
	onCancel,
	onChange,
	onSaveEdited,
	onSaveReviewed,
	profile,
}: {
	error: string | null;
	isSaving: boolean;
	onCancel: () => void;
	onChange: (profile: CandidateProfile) => void;
	onSaveEdited: () => void;
	onSaveReviewed: () => void;
	profile: CandidateProfile;
}) {
	const skillText = profile.skills.join("\n");
	const certificationText = profile.certifications.join("\n");
	const educationText = profile.education.map((item) => [item.degree, item.field, item.school, item.year].filter(Boolean).join(" | ")).join("\n");

	function updateContact(field: string, value: string) {
		onChange({ ...profile, contact: { ...profile.contact, [field]: value } });
	}

	function updateExperienceBullets(index: number, value: string) {
		const experience = profile.experience.map((item, itemIndex) =>
			itemIndex === index ? { ...item, bullets: linesFromText(value).slice(0, 30) } : item,
		);
		onChange({ ...profile, experience });
	}

	function updateExperienceField(index: number, field: keyof CandidateProfile["experience"][number], value: string) {
		const experience = profile.experience.map((item, itemIndex) =>
			itemIndex === index ? { ...item, [field]: value } : item,
		);
		onChange({ ...profile, experience });
	}

	function updateEducationField(index: number, field: keyof CandidateProfile["education"][number], value: string) {
		const education = profile.education.map((item, itemIndex) =>
			itemIndex === index ? { ...item, [field]: value } : item,
		);
		onChange({ ...profile, education });
	}

	return (
		<div className="rounded-lg border border-[#b9dcc8] bg-[#f6fbf8] p-4">
			<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
				<div>
					<p className="text-sm font-semibold text-[#17231d]">Review extracted profile</p>
					<p className="mt-1 text-xs text-[#637569]">Edit only facts present in the resume or facts you have confirmed.</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button disabled={isSaving} onClick={onCancel} size="sm" type="button" variant="ghost">
						Cancel
					</Button>
					<Button disabled={isSaving} onClick={onSaveReviewed} size="sm" type="button" variant="secondary">
						Save reviewed profile
					</Button>
					<Button disabled={isSaving} onClick={onSaveEdited} size="sm" type="button">
						Save edits
					</Button>
				</div>
			</div>
			{error ? <div className="mb-4 rounded-md border border-[#f3c4be] bg-[#fff3f1] px-3 py-2 text-sm text-[#9c3024]">{error}</div> : null}
			<div className="grid gap-3 md:grid-cols-2">
				<LabeledInput label="Name" value={profile.contact.name ?? ""} onChange={(value) => updateContact("name", value)} />
				<LabeledInput label="Email" value={profile.contact.email ?? ""} onChange={(value) => updateContact("email", value)} />
				<LabeledInput label="Phone" value={profile.contact.phone ?? ""} onChange={(value) => updateContact("phone", value)} />
				<LabeledInput label="Location" value={profile.contact.location ?? ""} onChange={(value) => updateContact("location", value)} />
				<LabeledInput label="LinkedIn" value={profile.contact.linkedin ?? ""} onChange={(value) => updateContact("linkedin", value)} />
				<LabeledInput label="GitHub" value={profile.contact.github ?? ""} onChange={(value) => updateContact("github", value)} />
				<LabeledInput label="Website" value={profile.contact.website ?? ""} onChange={(value) => updateContact("website", value)} />
			</div>
			<div className="mt-4">
				<LabeledTextarea
					label="Summary"
					value={profile.summary ?? ""}
					onChange={(value) => onChange({ ...profile, summary: value })}
				/>
			</div>
			<div className="mt-4 grid gap-4 lg:grid-cols-2">
				<LabeledTextarea
					label="Top skills"
					value={skillText}
					onChange={(value) =>
						onChange({
							...profile,
							skills: linesFromText(value).slice(0, 120),
							skillSignals: linesFromText(value).slice(0, 120).map((skill) => ({
								name: skill,
								source: "skills_section",
								confidence: "high",
								occurrences: 1,
							})),
						})
					}
				/>
				<LabeledTextarea
					label="Certifications"
					value={certificationText}
					onChange={(value) => onChange({ ...profile, certifications: linesFromText(value).slice(0, 40) })}
				/>
				<LabeledTextarea
					label="Education"
					value={educationText}
					onChange={(value) => onChange({ ...profile, education: parseEducationText(value).slice(0, 12) })}
				/>
				<div className="space-y-3">
					<p className="text-sm font-semibold text-[#17231d]">Experience bullets</p>
					{profile.experience.length ? (
						profile.experience.map((item, index) => (
							<div className="rounded-md border border-[#dce6df] bg-white/70 p-3" key={`${item.title ?? "experience"}-${index}`}>
								<p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#718078]">
									{[item.title, item.company].filter(Boolean).join(" - ") || `Experience ${index + 1}`}
								</p>
								<div className="grid gap-2 md:grid-cols-2">
									<LabeledInput label="Title" value={item.title ?? ""} onChange={(value) => updateExperienceField(index, "title", value)} />
									<LabeledInput label="Company" value={item.company ?? ""} onChange={(value) => updateExperienceField(index, "company", value)} />
									<LabeledInput label="Location" value={item.location ?? ""} onChange={(value) => updateExperienceField(index, "location", value)} />
									<LabeledInput label="Start date" value={item.startDate ?? ""} onChange={(value) => updateExperienceField(index, "startDate", value)} />
									<LabeledInput label="End date" value={item.endDate ?? ""} onChange={(value) => updateExperienceField(index, "endDate", value)} />
								</div>
								<div className="mt-2">
									<LabeledTextarea label="Bullets" value={item.bullets.join("\n")} onChange={(value) => updateExperienceBullets(index, value)} />
								</div>
							</div>
						))
					) : (
						<LabeledTextarea
							label="Experience bullets"
							value=""
							onChange={(value) => onChange({ ...profile, experience: [{ bullets: linesFromText(value).slice(0, 30) }] })}
						/>
					)}
				</div>
				<div className="space-y-3">
					<p className="text-sm font-semibold text-[#17231d]">Education details</p>
					{profile.education.length ? profile.education.map((item, index) => (
						<div className="grid gap-2 rounded-md border border-[#dce6df] bg-white/70 p-3 md:grid-cols-2" key={`${item.school ?? "education"}-${index}`}>
							<LabeledInput label="Degree" value={item.degree ?? ""} onChange={(value) => updateEducationField(index, "degree", value)} />
							<LabeledInput label="Field" value={item.field ?? ""} onChange={(value) => updateEducationField(index, "field", value)} />
							<LabeledInput label="School" value={item.school ?? ""} onChange={(value) => updateEducationField(index, "school", value)} />
							<LabeledInput label="Year" value={item.year ?? ""} onChange={(value) => updateEducationField(index, "year", value)} />
						</div>
					)) : null}
				</div>
			</div>
		</div>
	);
}

function LabeledInput({ label, onChange, value }: { label: string; onChange: (value: string) => void; value: string }) {
	return (
		<label className="block">
			<span className="mb-1 block text-xs font-semibold uppercase tracking-[0.12em] text-[#718078]">{label}</span>
			<Input value={value} onChange={(event) => onChange(event.target.value)} />
		</label>
	);
}

function LabeledTextarea({ label, onChange, value }: { label: string; onChange: (value: string) => void; value: string }) {
	return (
		<label className="block">
			<span className="mb-1 block text-xs font-semibold uppercase tracking-[0.12em] text-[#718078]">{label}</span>
			<Textarea className="min-h-32" value={value} onChange={(event) => onChange(event.target.value)} />
		</label>
	);
}

function linesFromText(value: string) {
	return value
		.split(/\n+/)
		.map((line) => line.trim().replace(/^-\s+/, ""))
		.filter(Boolean);
}

function parseEducationText(value: string): CandidateProfile["education"] {
	return linesFromText(value).map((line) => {
		const [degree, field, school, year] = line.split("|").map((part) => part.trim());
		return { degree, field, school, year };
	});
}

function normalizeEditableProfile(profile: CandidateProfile, status: "reviewed" | "edited"): CandidateProfile {
	return {
		...profile,
		profileReviewStatus: status,
		skills: profile.skills.map((skill) => skill.trim()).filter(Boolean).slice(0, 120),
		skillSignals: (profile.skillSignals ?? profile.skills.map((skill) => ({ name: skill, source: "skills_section" as const, confidence: "high" as const, occurrences: 1 }))).slice(0, 120),
		impactHighlights: profile.impactHighlights ?? [],
		experience: profile.experience.map((item) => ({
			...item,
			bullets: item.bullets.map((bullet) => bullet.trim()).filter(Boolean).slice(0, 30),
		})),
		education: profile.education.slice(0, 12),
		certifications: profile.certifications.map((certification) => certification.trim()).filter(Boolean).slice(0, 40),
		languages: profile.languages ?? [],
		links: profile.links ?? [],
	};
}

function coreContactFields(profile: CandidateProfile) {
	return [
		{ label: "Name", found: Boolean(profile.contact.name) },
		{ label: "Email", found: Boolean(profile.contact.email) },
		{ label: "Phone or location", found: Boolean(profile.contact.phone || profile.contact.location) },
		{ label: "Professional link or location", found: Boolean(profile.contact.linkedin || profile.contact.github || profile.contact.website || profile.contact.location) },
	];
}

function Metric({ label, sublabel, value }: { label: string; sublabel?: string; value: string }) {
	return (
		<div className="rounded-lg border border-[#dce6df] bg-white/70 p-4">
			<p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#718078]">{label}</p>
			<p className="mt-2 text-2xl font-semibold text-[#17231d]">{value}</p>
			{sublabel ? <p className="mt-1 text-xs font-medium text-[#637569]">{sublabel}</p> : null}
		</div>
	);
}

function TailoredCvCard({
	copyState,
	error,
	extractionConfidence,
	extractionWarnings,
	profileReviewStatus,
	isLoading,
	jobDescription,
	onChange,
	onCopy,
	onGenerate,
	result,
}: {
	copyState: string;
	error: string | null;
	extractionConfidence: number;
	extractionWarnings: string[];
	profileReviewStatus: "extracted" | "reviewed" | "edited";
	isLoading: boolean;
	jobDescription: string;
	onChange: (value: string) => void;
	onCopy: () => void;
	onGenerate: () => void;
	result: TailoredResult;
}) {
	const profileReviewed = profileReviewStatus === "reviewed" || profileReviewStatus === "edited";
	const profileTooWeak = extractionConfidence < 50 && !profileReviewed;
	const profileNeedsReviewBeforeGeneration = extractionConfidence < 70 && !profileReviewed;
	const profileNeedsUseReviewWarning = extractionConfidence >= 80 && !profileReviewed;
	const profileHasWarnings = extractionWarnings.length > 0;

	return (
		<Card>
			<CardHeader>
				<CardTitle>Generate tailored CV</CardTitle>
				<CardDescription>Local mock generation from the extracted profile and pasted job description.</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<Textarea
					placeholder="Paste a job description here..."
					value={jobDescription}
					onChange={(event) => onChange(event.target.value)}
				/>
				{error ? <div className="rounded-md border border-[#f3c4be] bg-[#fff3f1] px-3 py-2 text-sm text-[#9c3024]">{error}</div> : null}
				{profileReviewed ? (
					<div className="rounded-md border border-[#b9dcc8] bg-[#effaf3] px-3 py-2 text-sm text-[#27533b]">
						Using reviewed profile.
					</div>
				) : null}
				{(profileHasWarnings || profileNeedsUseReviewWarning) && !profileReviewed ? (
					<div className="rounded-md border border-[#efc86f] bg-[#fff9e8] px-3 py-2 text-sm text-[#7b5310]">
						Review extracted profile before using generated CV.
					</div>
				) : null}
				{profileNeedsReviewBeforeGeneration ? (
					<div className="rounded-md border border-[#efc86f] bg-[#fff9e8] px-3 py-2 text-sm text-[#7b5310]">
						Review or edit the extracted profile before generating. Extraction confidence is {extractionConfidence}%.
					</div>
				) : null}
				<Button disabled={profileTooWeak || profileNeedsReviewBeforeGeneration || isLoading || jobDescription.trim().length < 50} onClick={() => onGenerate()} type="button">
					{isLoading ? "Generating..." : "Generate tailored CV"}
				</Button>
				{result ? (
					<div className="space-y-4">
						<MatchPanel match={result.match} />
						<div className="rounded-lg border border-[#dce6df] bg-[#fbfdfb] p-5 shadow-sm">
							<div className="flex flex-wrap items-center justify-between gap-3">
								<p className="text-sm font-semibold text-[#17231d]">Tailored CV preview</p>
								<div className="flex gap-2">
									<Button onClick={onCopy} size="sm" type="button" variant="secondary">
										<Copy className="h-4 w-4" />
										{copyState}
									</Button>
									<Button size="sm" type="button" variant="secondary" onClick={() => window.open(`/api/generated-resumes/${result.generatedResumeId}/download-docx`, "_blank")}>
										<Download className="h-4 w-4" />
										Download DOCX
									</Button>
								</div>
							</div>
							{result.warnings.length ? (
								<ul className="mt-3 space-y-1 text-sm text-[#7b5310]">
									{result.warnings.map((warning) => (
										<li key={warning}>{warning}</li>
									))}
								</ul>
							) : null}
							<pre className="mt-4 max-h-[520px] overflow-auto whitespace-pre-wrap rounded-md border border-[#dce6df] bg-white p-5 text-sm leading-6 text-[#17231d]">
								{result.markdown}
							</pre>
						</div>
					</div>
				) : null}
			</CardContent>
		</Card>
	);
}

function MatchPanel({ compact = false, match }: { compact?: boolean; match: MatchScore }) {
	return (
		<div className="rounded-lg border border-[#dce6df] bg-white/70 p-4">
			<div className="grid gap-4 md:grid-cols-4">
				<ScoreMetric label="Job match" value={match.overallMatchScore} />
				<ScoreMetric label="Skills" value={match.skillMatchScore} />
				<ScoreMetric label="Experience" value={match.experienceMatchScore} />
				<ScoreMetric label="Keywords" value={match.keywordMatchScore} />
			</div>
			{compact ? null : (
				<div className="mt-5 space-y-5">
					<div className="grid gap-4 lg:grid-cols-3">
						<TagList label="Matched skills" items={match.matchedSkills} tone="good" />
						<TagList label="Missing required" items={match.missingRequiredSkills} tone="risk" />
						<TagList label="Missing preferred" items={match.missingPreferredSkills} tone="warn" />
					</div>
					<div className="grid gap-4 lg:grid-cols-2">
						<PreviewList title="Match reasons" items={match.matchReasons} />
						<PreviewList title="Risks" items={match.risks} />
					</div>
				</div>
			)}
		</div>
	);
}

function ScoreMetric({ label, value }: { label: string; value: number }) {
	return (
		<div>
			<div className="mb-2 flex items-center justify-between text-sm">
				<span className="font-semibold text-[#17231d]">{label}</span>
				<span>{value}%</span>
			</div>
			<Progress value={value} />
		</div>
	);
}

function TagList({ items, label, tone }: { items: string[]; label: string; tone: "good" | "warn" | "risk" }) {
	const color = tone === "good" ? "border-[#b9dcc8] bg-[#effaf3]" : tone === "warn" ? "border-[#efcf87] bg-[#fff9e8]" : "border-[#efb0a8] bg-[#fff3f1]";
	return (
		<div>
			<p className="mb-2 text-sm font-semibold text-[#17231d]">{label}</p>
			<div className="flex flex-wrap gap-2">
				{items.length ? items.map((item) => <Badge className={color} key={item}>{item}</Badge>) : <span className="text-sm text-[#718078]">None</span>}
			</div>
		</div>
	);
}

function ParseSummary({ parse }: { parse: NonNullable<UploadState>["parse"] }) {
	const textLengthWarning =
		parse.textLength < 500
			? "Extracted text is very short. The file may be scanned or incomplete."
			: parse.textLength < 1500
				? "Extracted text is limited. Review extracted profile."
				: null;
	const warnings = Array.from(new Set([...(parse.warnings ?? []), ...(textLengthWarning ? [textLengthWarning] : [])]));
	const showWarning = warnings.length > 0;
	const parseDetails = [
		`Parse method: ${parse.method.toUpperCase()}`,
		parse.pages ? `Pages: ${parse.pages}` : null,
		parse.lineCount ? `Lines: ${parse.lineCount}` : null,
		`Parsed text length: ${parse.textLength.toLocaleString()} characters`,
	]
		.filter(Boolean)
		.join(" | ");

	return (
		<Card className={showWarning ? "border-[#f1c46b] bg-[#fff9e8]" : undefined}>
			<CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
				<div>
					<p className="text-sm font-semibold text-[#17231d]">Extracted resume text</p>
					<p className="mt-1 text-sm text-[#637569]">{parseDetails}</p>
					<p className="mt-1 text-sm text-[#637569]">Local mock analysis based on extracted resume text</p>
				</div>
				{showWarning ? (
					<div className="rounded-md border border-[#efc86f] bg-white/70 px-3 py-2 text-sm text-[#7b5310]">
						<p className="flex items-center gap-2 font-semibold">
							<AlertTriangle className="h-4 w-4" />
							Parser warning
						</p>
						<ul className="mt-2 space-y-1">
							{warnings.map((warning) => (
								<li key={warning}>{warning}</li>
							))}
						</ul>
					</div>
				) : null}
			</CardContent>
		</Card>
	);
}

function ParseErrorCard({ error }: { error: NonNullable<ParseError> }) {
	const suggestions = error.suggestions?.length
		? error.suggestions
		: ["Upload a DOCX version", "Upload a text-based PDF instead of a scanned PDF", "Try another PDF, DOC, or DOCX export"];

	return (
		<Card className="border-[#efb0a8] bg-[#fff3f1]">
			<CardContent className="p-5">
				<p className="flex items-center gap-2 text-sm font-semibold text-[#8f2c20]">
					<AlertTriangle className="h-4 w-4" />
					Resume parsing failed
				</p>
				<p className="mt-2 text-sm text-[#69382f]">
					{error.message ?? error.error ?? "We could not extract readable text from this resume."}
				</p>
				{error.details ? <p className="mt-2 text-xs text-[#855249]">{error.details}</p> : null}
				<ul className="mt-4 space-y-1 text-sm text-[#69382f]">
					{suggestions.map((suggestion) => (
						<li key={suggestion}>{suggestion}</li>
					))}
				</ul>
			</CardContent>
		</Card>
	);
}

function EmptyState({ text }: { text: string }) {
	return (
		<div className="flex min-h-32 flex-col items-center justify-center rounded-lg border border-dashed border-[#cad8d0] bg-white/55 p-5 text-center text-sm text-[#718078]">
			<FileSearch className="mb-3 h-6 w-6 text-[#9aaaa1]" />
			{text}
		</div>
	);
}
