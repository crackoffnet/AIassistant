import { cookies } from "next/headers";

import { ButtonLink } from "@/components/ui/button";

export default async function DashboardPage() {
	const cookieStore = await cookies();
	const hasSessionPlaceholder = Boolean(cookieStore.get("scorecruit_user_id")?.value);

	return (
		<main className="min-h-screen bg-[#f7faf8] text-[#16231b]">
			<div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-8">
				<header className="flex items-center justify-between border-b border-[#dce5de] pb-5">
					<div>
						<p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#637569]">Scorecruit</p>
						<h1 className="mt-2 text-2xl font-semibold">Dashboard</h1>
					</div>
					<ButtonLink href="/" variant="secondary">
						Back to Home
					</ButtonLink>
				</header>

				<section className="grid flex-1 gap-6 py-8 lg:grid-cols-[260px_1fr]">
					<aside className="rounded-lg border border-[#dce5de] bg-white p-5">
						<nav className="space-y-2 text-sm font-medium text-[#4f6256]">
							<p className="rounded-md bg-[#edf3ef] px-3 py-2 text-[#153a2a]">Overview</p>
							<p className="px-3 py-2">Resumes</p>
							<p className="px-3 py-2">Job Matches</p>
							<p className="px-3 py-2">Applications</p>
							<p className="px-3 py-2">Billing</p>
						</nav>
					</aside>

					<div className="rounded-lg border border-[#dce5de] bg-white p-6">
						{hasSessionPlaceholder ? (
							<div>
								<p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#637569]">
									Protected workspace
								</p>
								<h2 className="mt-3 text-3xl font-semibold">Your resume command center is ready.</h2>
								<p className="mt-4 max-w-2xl text-[#52645a]">
									Upload, scoring, job matching, and usage reporting will attach here as the product logic is
									implemented.
								</p>
							</div>
						) : (
							<div className="max-w-2xl">
								<p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#637569]">
									Protected placeholder
								</p>
								<h2 className="mt-3 text-3xl font-semibold">Authentication will unlock this dashboard.</h2>
								<p className="mt-4 text-[#52645a]">
									The shell is wired for a session cookie placeholder now. Full auth can be added without
									reshaping the app routes.
								</p>
							</div>
						)}
					</div>
				</section>
			</div>
		</main>
	);
}
