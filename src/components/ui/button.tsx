import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/cn";

const buttonVariants = cva(
	"inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] disabled:pointer-events-none disabled:opacity-60",
	{
		variants: {
			variant: {
				default: "bg-[#10251f] text-white shadow-sm hover:bg-[#173a31]",
				secondary: "border border-[#ccd8d1] bg-white text-[#14231d] hover:border-[#6b8175] hover:bg-[#f5f8f5]",
				ghost: "text-[#14231d] hover:bg-[#eaf1ed]",
				accent: "bg-[#d7ff7a] text-[#172014] hover:bg-[#c9f25f]",
			},
			size: {
				default: "h-11 px-5",
				sm: "h-9 px-3",
				icon: "h-10 w-10 px-0",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, ...props }: ButtonProps) {
	return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> &
	VariantProps<typeof buttonVariants> & {
		children: ReactNode;
		href: string;
	};

export function ButtonLink({ children, className, variant, size, ...props }: ButtonLinkProps) {
	return (
		<Link className={cn(buttonVariants({ variant, size }), className)} {...props}>
			{children}
		</Link>
	);
}
