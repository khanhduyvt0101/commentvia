import type * as React from "react";
import { cn } from "@/lib/utils";

/** Loading block in `--line` with a 1.2 s shimmer (spec §5.8; the shimmer stops under reduced motion). */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			aria-hidden
			data-slot="skeleton"
			className={cn("cv-skeleton cv-shimmer", className)}
			{...props}
		/>
	);
}

export { Skeleton };
