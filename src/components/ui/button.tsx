import Link from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/cn";

type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
	children: ReactNode;
	href: string;
	variant?: "primary" | "secondary" | "ghost";
};

const variants = {
	primary: "bg-[#153a2a] text-white hover:bg-[#0f2a1f]",
	secondary: "border border-[#c6d2ca] bg-white text-[#153a2a] hover:border-[#153a2a]",
	ghost: "text-[#153a2a] hover:bg-[#edf3ef]",
};

export function ButtonLink({ children, className, variant = "primary", ...props }: ButtonLinkProps) {
	return (
		<Link
			className={cn(
				"inline-flex h-11 items-center justify-center rounded-md px-5 text-sm font-semibold transition",
				variants[variant],
				className,
			)}
			{...props}
		>
			{children}
		</Link>
	);
}
