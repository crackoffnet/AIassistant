import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
	return (
		<span
			className={cn(
				"inline-flex items-center rounded-full border border-[#cad8d0] bg-white/80 px-2.5 py-1 text-xs font-semibold text-[#42534a]",
				className,
			)}
			{...props}
		/>
	);
}
