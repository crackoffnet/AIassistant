import { BarChart3, BriefcaseBusiness, FileText, Home, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

import { ButtonLink } from "@/components/ui/button";

const navItems = [
	{ label: "Overview", icon: Home },
	{ label: "Resumes", icon: FileText },
	{ label: "Matches", icon: BriefcaseBusiness },
	{ label: "Usage", icon: BarChart3 },
	{ label: "Security", icon: ShieldCheck },
];

export function AppShell({ children }: { children: ReactNode }) {
	return (
		<main className="min-h-screen bg-[radial-gradient(circle_at_top_left,#e8fff0_0,#f7faf7_30%,#e9eef5_78%)] text-[#16231b]">
			<div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-6 lg:px-8">
				<header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#cfdbd5]/80 pb-5">
					<div>
						<p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#60746a]">Scorecruit</p>
						<h1 className="mt-2 text-2xl font-semibold">Local dashboard</h1>
					</div>
					<div className="flex items-center gap-3">
						<ButtonLink href="/api/health" variant="secondary">
							API Health
						</ButtonLink>
						<ButtonLink href="/" variant="ghost">
							Home
						</ButtonLink>
					</div>
				</header>

				<section className="grid flex-1 gap-6 py-7 lg:grid-cols-[240px_minmax(0,1fr)]">
					<aside className="h-fit min-w-0 rounded-lg border border-white/70 bg-white/85 p-3 shadow-sm backdrop-blur lg:sticky lg:top-6">
						<nav className="flex gap-2 overflow-x-auto lg:block lg:space-y-1 lg:overflow-visible">
							{navItems.map((item, index) => {
								const Icon = item.icon;
								return (
									<div
										key={item.label}
										className={
											index === 0
												? "flex shrink-0 items-center gap-3 rounded-md bg-[#10251f] px-3 py-2.5 text-sm font-semibold text-white"
												: "flex shrink-0 items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-[#5c6b63]"
										}
									>
										<Icon className="h-4 w-4" />
										{item.label}
									</div>
								);
							})}
						</nav>
					</aside>
					<div className="min-w-0">{children}</div>
				</section>
			</div>
		</main>
	);
}
