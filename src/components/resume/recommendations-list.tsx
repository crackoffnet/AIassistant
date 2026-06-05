import { AlertTriangle, Sparkles, ThumbsUp } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RecommendationsList({
	recommendations,
	strengths,
	issues,
}: {
	recommendations: string[];
	strengths: string[];
	issues: string[];
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Recommendations</CardTitle>
			</CardHeader>
			<CardContent className="grid gap-5 lg:grid-cols-3">
				<Column icon={Sparkles} title="Next moves" items={recommendations} />
				<Column icon={ThumbsUp} title="Strengths" items={strengths} />
				<Column icon={AlertTriangle} title="Issues" items={issues} />
			</CardContent>
		</Card>
	);
}

function Column({
	icon: Icon,
	title,
	items,
}: {
	icon: typeof Sparkles;
	title: string;
	items: string[];
}) {
	return (
		<div className="rounded-lg border border-[#dce6df] bg-white/70 p-4">
			<h3 className="flex items-center gap-2 text-sm font-semibold text-[#17231d]">
				<Icon className="h-4 w-4 text-[#0f766e]" />
				{title}
			</h3>
			{items.length ? (
				<ul className="mt-3 space-y-2 text-sm leading-6 text-[#5a6961]">
					{items.map((item) => (
						<li key={item}>{item}</li>
					))}
				</ul>
			) : (
				<p className="mt-3 text-sm text-[#718078]">No items yet.</p>
			)}
		</div>
	);
}
