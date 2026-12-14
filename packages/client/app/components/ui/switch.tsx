import { Switch as SwitchPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Toggle (Radix Switch). The visible track is 44x26; a transparent ::before extends the hit area to 44x44
 * (spec §7 touch targets).
 */
function Switch({
	className,
	...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
	return (
		<SwitchPrimitive.Root
			data-slot="switch"
			className={cn(
				"peer relative inline-flex h-[26px] w-11 shrink-0 items-center rounded-full border border-transparent transition-colors duration-[var(--d-fast)] outline-none before:absolute before:-inset-y-[9px] before:inset-x-0 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-brand-fill data-[state=unchecked]:bg-queued",
				className,
			)}
			{...props}
		>
			<SwitchPrimitive.Thumb
				data-slot="switch-thumb"
				className="pointer-events-none block size-5 rounded-full bg-white shadow-sm ring-0 transition-transform duration-[var(--d-base)] ease-[var(--ease-pop)] data-[state=checked]:translate-x-[20px] data-[state=unchecked]:translate-x-[2px] rtl:data-[state=checked]:-translate-x-[20px] rtl:data-[state=unchecked]:-translate-x-[2px]"
			/>
		</SwitchPrimitive.Root>
	);
}

export { Switch };
