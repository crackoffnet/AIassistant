import { ArrowRight, Database, FileText, LockKeyhole, Mail, ShieldCheck, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
	{
		title: "ATS-style scoring",
		description: "Get clear sub-scores for structure, clarity, keywords, experience, and formatting.",
		icon: FileText,
	},
	{
		title: "Mock AI first",
		description: "Develop the scoring workflow locally without paying for external AI calls.",
		icon: Sparkles,
	},
	{
		title: "Private file storage",
		description: "Resume uploads go into a private S3-compatible MinIO bucket on your laptop.",
		icon: LockKeyhole,
	},
	{
		title: "Migration ready",
		description: "Postgres, S3 APIs, validation, audit logs, and usage events map cleanly to real infra later.",
		icon: Database,
	},
];

export default function Home() {
	return (
		<main className="min-h-screen overflow-hidden bg-[#f7faf7] text-[#142019]">
			<section className="relative min-h-[92vh] px-5 py-6 lg:px-8">
				<div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,#dcffe9_0,#f7faf7_28%,transparent_52%),linear-gradient(135deg,#f7faf7_0%,#e8edf7_56%,#f8f1e6_100%)]" />
				<div className="relative mx-auto flex min-h-[calc(92vh-3rem)] max-w-7xl flex-col">
					<nav className="flex items-center justify-between">
						<div>
							<p className="text-lg font-bold tracking-tight">Scorecruit</p>
							<p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#637569]">Local-first beta</p>
						</div>
						<ButtonLink href="/dashboard" variant="secondary">
							Open Dashboard
						</ButtonLink>
					</nav>

					<div className="grid flex-1 items-center gap-10 py-12 lg:grid-cols-[1fr_500px]">
						<div className="max-w-3xl">
							<Badge className="mb-6">Postgres + MinIO + Mailpit ready</Badge>
							<h1 className="text-5xl font-semibold leading-[1.02] text-[#10251f] sm:text-7xl">
								Score your resume. Match better jobs.
							</h1>
							<p className="mt-7 max-w-2xl text-lg leading-8 text-[#52645a]">
								Upload your resume, get an ATS-style score, personalized recommendations, and job match
								insights before you apply.
							</p>
							<div className="mt-9 flex flex-col gap-3 sm:flex-row">
								<ButtonLink href="/dashboard" variant="default">
									Open Dashboard
									<ArrowRight className="h-4 w-4" />
								</ButtonLink>
								<ButtonLink href="/api/health" variant="secondary">
									Check API Health
								</ButtonLink>
							</div>
						</div>

						<div className="rounded-lg border border-white/70 bg-white/70 p-4 shadow-[0_28px_90px_rgba(23,58,49,0.18)] backdrop-blur">
							<div className="rounded-lg bg-[#10251f] p-5 text-white">
								<div className="flex items-start justify-between gap-4">
									<div>
										<p className="text-sm text-white/62">Resume readiness</p>
										<p className="mt-2 text-6xl font-semibold">84</p>
									</div>
									<Badge className="border-white/15 bg-white/10 text-white">Mock AI</Badge>
								</div>
								<div className="mt-8 space-y-4">
									<Metric label="ATS readiness" value="88%" width="88%" />
									<Metric label="Keywords" value="81%" width="81%" />
									<Metric label="Clarity" value="76%" width="76%" />
								</div>
							</div>
							<div className="mt-4 grid gap-3 sm:grid-cols-2">
								<div className="rounded-lg border border-[#dce5de] bg-white p-4">
									<p className="text-sm text-[#637569]">Storage</p>
									<p className="mt-2 font-semibold">Private MinIO bucket</p>
								</div>
								<div className="rounded-lg border border-[#dce5de] bg-white p-4">
									<p className="text-sm text-[#637569]">Database</p>
									<p className="mt-2 font-semibold">Local Postgres schema</p>
								</div>
							</div>
						</div>
					</div>
				</div>
			</section>

			<section className="border-t border-[#d8e2dc] bg-white px-5 py-16 lg:px-8">
				<div className="mx-auto grid max-w-7xl gap-5 md:grid-cols-2 lg:grid-cols-4">
					{features.map((feature) => {
						const Icon = feature.icon;
						return (
							<Card key={feature.title} className="bg-[#fbfdfb]">
								<CardContent className="p-5">
									<div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#e7f3ed] text-[#0f766e]">
										<Icon className="h-5 w-5" />
									</div>
									<h2 className="mt-5 text-lg font-semibold">{feature.title}</h2>
									<p className="mt-3 text-sm leading-6 text-[#5d6e64]">{feature.description}</p>
								</CardContent>
							</Card>
						);
					})}
				</div>
				<div className="mx-auto mt-8 grid max-w-7xl gap-5 lg:grid-cols-2">
					<Card className="bg-[#10251f] text-white">
						<CardContent className="p-6">
							<ShieldCheck className="h-6 w-6 text-[#d7ff7a]" />
							<h2 className="mt-4 text-xl font-semibold">Security and privacy foundation</h2>
							<p className="mt-3 text-sm leading-6 text-white/70">
								Local rate limiting, Turnstile bypass for dev, private object storage, audit logs, and secure
								headers are wired without requiring paid services.
							</p>
						</CardContent>
					</Card>
					<Card className="bg-[#fbf6ec]">
						<CardContent className="p-6">
							<Mail className="h-6 w-6 text-[#9a5b18]" />
							<h2 className="mt-4 text-xl font-semibold">Email testing without sending</h2>
							<p className="mt-3 text-sm leading-6 text-[#6f604d]">
								Mailpit is included in Docker Compose so auth and product emails can be tested locally before
								Resend or another provider is introduced.
							</p>
						</CardContent>
					</Card>
				</div>
			</section>
		</main>
	);
}

function Metric({ label, value, width }: { label: string; value: string; width: string }) {
	return (
		<div>
			<div className="mb-2 flex justify-between text-sm">
				<span>{label}</span>
				<span>{value}</span>
			</div>
			<div className="h-2 rounded-full bg-white/15">
				<div className="h-2 rounded-full bg-[#d7ff7a]" style={{ width }} />
			</div>
		</div>
	);
}
