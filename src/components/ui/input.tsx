import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
	return (
		<input
			className={cn(
				"h-11 w-full rounded-md border border-[#cdd8d2] bg-white px-3 text-sm text-[#14231d] shadow-sm outline-none transition placeholder:text-[#8b9891] focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15",
				className,
			)}
			{...props}
		/>
	);
}
