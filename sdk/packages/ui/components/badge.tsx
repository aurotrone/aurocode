"use client";

import { clsx } from "clsx";
import {
	type ForwardedRef,
	forwardRef,
	type HTMLAttributes,
	type NamedExoticComponent,
	type RefAttributes,
} from "react";
import { ButtonControl, type ButtonControlProps } from "./button-control.js";

interface BadgeStyleProps {
	tone?: "neutral" | "accent" | "info" | "success" | "warning" | "error";
	/** Ghost badges are transparent; clickable badges gain a fill on hover. */
	variant?: "soft" | "ghost";
	size?: "sm" | "xs" | "xxs";
}

/** Default span props; remains extendable for existing consumer wrappers. */
export interface BadgeProps
	extends BadgeStyleProps,
		HTMLAttributes<HTMLSpanElement> {
	interactive?: false;
}

export interface InteractiveBadgeProps
	extends BadgeStyleProps,
		Omit<ButtonControlProps, "asChild"> {
	asChild?: never;
	/** Explicitly render a native button instead of the default span. */
	interactive: true;
}

const colorClasses = {
	neutral: "text-aurocode-ui-muted-foreground",
	accent: "text-aurocode-ui-accent-foreground",
	info: "text-aurocode-ui-info-text",
	success: "text-aurocode-ui-success-text",
	warning: "text-aurocode-ui-warning-text",
	error: "text-aurocode-ui-error-text",
};

const surfaceClasses = {
	neutral: "border-(--neutral-a4) bg-(--neutral-a2)",
	accent: "border-(--accent-a4) bg-aurocode-ui-accent",
	info: "border-aurocode-ui-info-border bg-aurocode-ui-info-surface",
	success: "border-aurocode-ui-success-border bg-aurocode-ui-success-surface",
	warning: "border-aurocode-ui-warning-border bg-aurocode-ui-warning-surface",
	error: "border-aurocode-ui-error-border bg-aurocode-ui-error-surface",
};

const sizeClasses = {
	sm: "px-1.5 py-0.5 text-aurocode-ui-sm gap-1.5",
	xs: "px-[0.3rem] py-[0.15rem] text-aurocode-ui-xs gap-1.5",
	xxs: "px-[0.3rem] py-[0.15rem] text-aurocode-ui-xxs gap-[0.3rem]",
};

// Match the soft surfaces used by secondary Buttons; Tailwind guards hover
// utilities behind the hover-capable media query.
const hoverClasses = {
	neutral: "hover:bg-(--neutral-3)",
	accent: "hover:bg-(--accent-4)",
	info: "hover:bg-[color-mix(in_srgb,var(--info-surface),var(--info-text)_6%)]",
	success:
		"hover:bg-[color-mix(in_srgb,var(--success-surface),var(--success-text)_6%)]",
	warning:
		"hover:bg-[color-mix(in_srgb,var(--warning-surface),var(--warning-text)_6%)]",
	error:
		"hover:bg-[color-mix(in_srgb,var(--error-surface),var(--error-text)_6%)]",
};

export const Badge = forwardRef<
	HTMLSpanElement | HTMLButtonElement,
	BadgeProps | InteractiveBadgeProps
>(
	(
		{ className, tone = "neutral", variant = "soft", size = "xs", ...props },
		ref,
	) => {
		const classes = clsx(
			"inline-flex shrink-0 items-center rounded-aurocode-ui-sm border font-aurocode-ui-medium [&>svg]:size-[1em] [&>svg]:shrink-0",
			colorClasses[tone],
			variant === "ghost"
				? "border-transparent bg-transparent"
				: surfaceClasses[tone],
			sizeClasses[size],
			className,
		);

		if (props.interactive) {
			const { interactive, ...buttonProps } = props;
			return (
				<ButtonControl
					{...buttonProps}
					asChild={false}
					className={clsx(
						"aurocode-ui-button",
						classes,
						variant === "soft"
							? hoverClasses[tone]
							: tone === "neutral"
								? "hover:bg-(--surface-hover) hover:text-aurocode-ui-foreground"
								: "hover:bg-[color-mix(in_srgb,currentColor_6%,transparent)]",
					)}
					data-slot="badge"
					ref={ref as ForwardedRef<HTMLButtonElement>}
				/>
			);
		}

		const { interactive, ...spanProps } = props;
		return (
			<span
				{...spanProps}
				className={classes}
				data-slot="badge"
				ref={ref as ForwardedRef<HTMLSpanElement>}
			/>
		);
	},
) as NamedExoticComponent<
	| (BadgeProps & RefAttributes<HTMLSpanElement>)
	| (InteractiveBadgeProps & RefAttributes<HTMLButtonElement>)
>;
Badge.displayName = "Badge";
