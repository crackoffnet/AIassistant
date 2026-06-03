import { ButtonLink } from "@/components/ui/button";

const features = [
	{
		title: "Resume score",
		description: "A clear readiness score that turns a messy resume review into a focused improvement plan.",
	},
	{
		title: "ATS checker",
		description: "Structure, formatting, and keyword checks designed for applicant tracking systems.",
	},
	{
		title: "Job match",
		description: "Compare your resume against target roles and understand where your fit is strongest.",
	},
	{
		title: "AI assistant",
		description: "Guided recommendations for stronger bullets, clearer positioning, and better targeting.",
	},
];

export default function Home() {
	return (
		<main className="min-h-screen bg-[#f7faf7] text-[#142019]">
			<section className="mx-auto grid min-h-screen w-full max-w-7xl items-center gap-12 px-6 py-10 lg:grid-cols-[1fr_520px] lg:px-10">
				<div className="max-w-3xl">
					<nav className="mb-16 flex items-center justify-between lg:mb-24">
						<p className="text-base font-bold tracking-tight">Scorecruit</p>
						<ButtonLink href="/dashboard" variant="ghost" className="h-10 px-4">
							Dashboard
						</ButtonLink>
					</nav>

					<p className="mb-5 text-sm font-semibold uppercase tracking-[0.18em] text-[#607466]">
						Private resume intelligence
					</p>
					<h1 className="text-5xl font-semibold leading-[1.02] text-[#122018] sm:text-7xl">
						Score your resume. Match better jobs.
					</h1>
					<p className="mt-7 max-w-2xl text-lg leading-8 text-[#4e6255]">
						Scorecruit helps candidates understand their resume quality, ATS readiness, and role fit before
						they apply. Built for secure uploads, private processing, and a premium job-search workflow.
					</p>

					<div className="mt-9 flex flex-col gap-3 sm:flex-row">
						<ButtonLink href="/api/health">Check API Health</ButtonLink>
						<ButtonLink href="/api/infra-check" variant="secondary">
							Check Infra
						</ButtonLink>
					</div>
				</div>

				<div className="relative rounded-xl border border-[#d7e2d9] bg-white p-5 shadow-[0_24px_80px_rgba(21,58,42,0.16)]">
					<div className="rounded-lg bg-[#153a2a] p-5 text-white">
						<div className="flex items-start justify-between">
							<div>
								<p className="text-sm text-[#bdd4c7]">Resume readiness</p>
								<p className="mt-2 text-5xl font-semibold">86</p>
							</div>
							<p className="rounded-full bg-white/12 px-3 py-1 text-sm">ATS strong</p>
						</div>
						<div className="mt-8 space-y-4">
							<div>
								<div className="mb-2 flex justify-between text-sm">
									<span>Keywords</span>
									<span>91%</span>
								</div>
								<div className="h-2 rounded-full bg-white/15">
									<div className="h-2 w-[91%] rounded-full bg-[#a8e6bd]" />
								</div>
							</div>
							<div>
								<div className="mb-2 flex justify-between text-sm">
									<span>Clarity</span>
									<span>78%</span>
								</div>
								<div className="h-2 rounded-full bg-white/15">
									<div className="h-2 w-[78%] rounded-full bg-[#f3d77a]" />
								</div>
							</div>
						</div>
					</div>

					<div className="mt-5 grid gap-3 sm:grid-cols-2">
						<div className="rounded-lg border border-[#e2eae4] p-4">
							<p className="text-sm text-[#637569]">Best match</p>
							<p className="mt-2 font-semibold">Senior Product Analyst</p>
							<p className="mt-1 text-sm text-[#637569]">92% fit score</p>
						</div>
						<div className="rounded-lg border border-[#e2eae4] p-4">
							<p className="text-sm text-[#637569]">Private storage</p>
							<p className="mt-2 font-semibold">R2-ready uploads</p>
							<p className="mt-1 text-sm text-[#637569]">No public resume bucket</p>
						</div>
					</div>
				</div>
			</section>

			<section className="border-t border-[#dce5de] bg-white px-6 py-20 lg:px-10">
				<div className="mx-auto grid max-w-7xl gap-5 md:grid-cols-2 lg:grid-cols-4">
					{features.map((feature) => (
						<article key={feature.title} className="rounded-lg border border-[#dce5de] p-5">
							<h2 className="text-lg font-semibold text-[#153a2a]">{feature.title}</h2>
							<p className="mt-3 text-sm leading-6 text-[#53675b]">{feature.description}</p>
						</article>
					))}
				</div>
				<div className="mx-auto mt-10 max-w-7xl rounded-lg border border-[#dce5de] bg-[#f7faf7] p-6">
					<h2 className="text-xl font-semibold">Secure and private by design</h2>
					<p className="mt-3 max-w-3xl text-[#53675b]">
						The foundation includes protected API structure, Turnstile placeholders, private R2 resume storage,
						audit logging primitives, rate limiting, and Neon Postgres schema ready for product logic.
					</p>
				</div>
			</section>
		</main>
	);
}
