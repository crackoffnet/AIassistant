import type { TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
	return (
		<textarea
			className={cn(
				"min-h-28 w-full rounded-md border border-[#cdd8d2] bg-white px-3 py-2 text-sm text-[#14231d] shadow-sm outline-none transition placeholder:text-[#8b9891] focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15",
				className,
			)}
			{...props}
		/>
	);
}
