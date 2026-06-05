import { Activity, CheckCircle2, FileText, Target, WandSparkles } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export type ScoreResult = {
	overallScore: number;
	atsScore: number;
	clarityScore: number;
	keywordScore: number;
	experienceScore: number;
	formattingScore: number;
	scoreLabel?: "Strong" | "Good" | "Needs improvement" | "Weak";
	scoreCapped?: boolean;
	scoreCapReasons?: string[];
};

const scoreRows = [
	{ key: "atsScore", label: "ATS readiness", icon: FileText },
	{ key: "clarityScore", label: "Clarity", icon: CheckCircle2 },
	{ key: "keywordScore", label: "Keywords", icon: Target },
	{ key: "experienceScore", label: "Experience", icon: Activity },
	{ key: "formattingScore", label: "Formatting", icon: WandSparkles },
] as const;

export function ScoreCard({ scores }: { scores: ScoreResult | null }) {
	if (!scores) {
		return (
			<Card className="bg-[#111f1a] text-white">
				<CardHeader>
					<CardTitle className="text-white">Resume score</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="rounded-lg border border-white/10 bg-white/8 p-5">
						<p className="text-sm text-white/66">No valid score yet. Upload a readable resume to analyze extracted text.</p>
						<p className="mt-6 text-6xl font-semibold text-white/20">--</p>
					</div>
				</CardContent>
			</Card>
		);
	}
	const reviewPending = scores.scoreCapReasons?.some((reason) => /reviewed|review/i.test(reason));

	return (
		<Card className="bg-[#111f1a] text-white">
			<CardHeader>
				<CardTitle className="text-white">Resume score</CardTitle>
			</CardHeader>
			<CardContent>
				<div className="grid gap-5 lg:grid-cols-[150px_1fr]">
					<div className="rounded-lg border border-white/10 bg-white/8 p-5">
						<p className="text-sm text-white/66">Overall</p>
						<p className="mt-2 text-6xl font-semibold">{scores.overallScore}</p>
						<p className="mt-2 text-lg font-semibold text-[#d7ff7a]">{scores.scoreLabel ?? labelForScore(scores.overallScore)}</p>
						<p className="mt-2 text-sm text-white/70">Local mock score - calibrated by extraction quality.</p>
						{reviewPending ? <p className="mt-2 text-sm font-semibold text-[#f2ffc4]">Review pending</p> : null}
						{scores.scoreCapped ? (
							<p className="mt-3 rounded-md border border-[#d7ff7a]/25 bg-[#d7ff7a]/10 p-2 text-xs text-[#f2ffc4]">
								{scores.scoreCapReasons?.[0] ?? "Score capped because profile review is pending."}
							</p>
						) : null}
					</div>
					<div className="space-y-4">
						{scoreRows.map((row) => {
							const Icon = row.icon;
							const value = scores[row.key];
							return (
								<div key={row.key}>
									<div className="mb-2 flex items-center justify-between text-sm">
										<span className="flex items-center gap-2 text-white/82">
											<Icon className="h-4 w-4" />
											{row.label}
										</span>
										<span className="font-semibold">{value}%</span>
									</div>
									<Progress value={value} className="bg-white/12" />
								</div>
							);
						})}
					</div>
				</div>
			</CardContent>
		</Card>
	);
}

function labelForScore(score: number): NonNullable<ScoreResult["scoreLabel"]> {
	if (score >= 90) return "Strong";
	if (score >= 75) return "Good";
	if (score >= 60) return "Needs improvement";
	return "Weak";
}
