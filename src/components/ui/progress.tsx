import { cn } from "@/lib/cn";

export function Progress({ value, className }: { value: number; className?: string }) {
	const width = Math.max(0, Math.min(100, value));

	return (
		<div className={cn("h-2.5 overflow-hidden rounded-full bg-[#dfe8e2]", className)}>
			<div
				className="h-full rounded-full bg-[linear-gradient(90deg,#0f766e,#87c23a,#d7ff7a)] transition-all"
				style={{ width: `${width}%` }}
			/>
		</div>
	);
}
