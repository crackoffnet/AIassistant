export default function Home() {
	return (
		<main className="min-h-screen bg-[#f8faf6] text-[#172019]">
			<section className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center gap-10 px-6 py-16 sm:px-10">
				<div className="max-w-3xl">
					<p className="mb-5 text-sm font-semibold uppercase tracking-[0.18em] text-[#506454]">Scorecruit</p>
					<h1 className="text-4xl font-semibold leading-tight text-[#142018] sm:text-6xl">
						Score your resume. Match better jobs.
					</h1>
					<p className="mt-6 max-w-2xl text-lg leading-8 text-[#405045]">
						Scorecruit is a resume checker and job match assistant for sharper applications. Upload a resume,
						get focused recommendations, compare fit against target roles, and build a practical path toward
						better matches.
					</p>
				</div>

				<div className="flex flex-col gap-3 sm:flex-row">
					<a
						className="inline-flex h-12 items-center justify-center rounded-md bg-[#1d3b2a] px-5 text-sm font-semibold text-white transition hover:bg-[#14291d]"
						href="/api/health"
					>
						Check API Health
					</a>
					<a
						className="inline-flex h-12 items-center justify-center rounded-md border border-[#aebbad] px-5 text-sm font-semibold text-[#1d3b2a] transition hover:border-[#1d3b2a] hover:bg-white"
						href="/api/infra-check"
					>
						Check Infra
					</a>
				</div>
			</section>
		</main>
	);
}
