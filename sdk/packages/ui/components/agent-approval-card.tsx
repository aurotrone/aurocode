"use client";

import { type ReactNode, useId } from "react";

export type AgentApprovalAction = "approve" | "reject";

export interface AgentApprovalCardProps {
	description?: ReactNode;
	detail?: ReactNode;
	error?: ReactNode;
	meta?: ReactNode;
	onApprove: () => void;
	onReject: () => void;
	responding?: AgentApprovalAction;
	title: ReactNode;
}

function Spinner() {
	return (
		<svg
			aria-hidden="true"
			className="aurocode-ui-agent-approval-card__spinner mr-1 size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] stroke-2"
			viewBox="0 0 24 24"
		>
			<path d="M21 12a9 9 0 1 1-6.219-8.56" />
		</svg>
	);
}

export function AgentApprovalCard({
	description,
	detail,
	error,
	meta,
	onApprove,
	onReject,
	responding,
	title,
}: AgentApprovalCardProps) {
	const titleId = useId();
	const isPending = responding !== undefined;

	return (
		<section
			aria-busy={isPending || undefined}
			aria-labelledby={titleId}
			className="aurocode-ui-agent-approval-card rounded-aurocode-ui-lg border border-aurocode-ui-border/80 bg-aurocode-ui-background/70 p-3"
		>
			<div className="aurocode-ui-agent-approval-card__header flex items-center justify-between gap-2">
				<div
					className="aurocode-ui-agent-approval-card__title font-aurocode-ui-medium text-aurocode-ui-foreground text-aurocode-ui-sm"
					id={titleId}
				>
					{title}
				</div>
				{meta ? (
					<div className="aurocode-ui-agent-approval-card__meta inline-flex items-center gap-1 text-[11px] text-aurocode-ui-muted-foreground">
						{meta}
					</div>
				) : null}
			</div>
			{description ? (
				<div className="aurocode-ui-agent-approval-card__description mt-1 text-[11px] text-aurocode-ui-muted-foreground">
					{description}
				</div>
			) : null}
			{detail != null ? (
				<pre className="aurocode-ui-agent-approval-card__detail max-h-44 max-w-full">
					{detail}
				</pre>
			) : null}
			{error ? (
				<div className="aurocode-ui-agent-approval-card__error">{error}</div>
			) : null}
			<div className="aurocode-ui-agent-approval-card__actions">
				<button
					className="aurocode-ui-agent-approval-card__button aurocode-ui-agent-approval-card__button--approve inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-aurocode-ui-md border-0 bg-aurocode-ui-primary px-3 font-aurocode-ui-medium text-aurocode-ui-primary-foreground transition-[color,background-color,border-color,box-shadow] duration-150 ease-[ease] [&:hover]:bg-aurocode-ui-primary-emphasis focus-visible:outline-3 focus-visible:outline-aurocode-ui-ring/50 focus-visible:outline-offset-0 disabled:pointer-events-none disabled:opacity-50"
					disabled={isPending}
					onClick={onApprove}
					type="button"
				>
					{responding === "approve" ? (
						<>
							<Spinner />
							Approving...
						</>
					) : (
						"Approve"
					)}
				</button>
				<button
					className="aurocode-ui-agent-approval-card__button aurocode-ui-agent-approval-card__button--reject inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-aurocode-ui-md border border-aurocode-ui-border bg-aurocode-ui-background px-3 font-aurocode-ui-medium text-aurocode-ui-foreground shadow-xs transition-[color,background-color,border-color,box-shadow] duration-150 ease-[ease] [&:hover]:bg-aurocode-ui-accent [&:hover]:text-aurocode-ui-accent-foreground focus-visible:outline-3 focus-visible:outline-aurocode-ui-ring/50 focus-visible:outline-offset-0 disabled:pointer-events-none disabled:opacity-50 aurocode-ui-dark:border-aurocode-ui-input aurocode-ui-dark:bg-aurocode-ui-input/30 aurocode-ui-dark:[&:hover]:bg-aurocode-ui-input/50"
					disabled={isPending}
					onClick={onReject}
					type="button"
				>
					{responding === "reject" ? (
						<>
							<Spinner />
							Rejecting...
						</>
					) : (
						"Reject"
					)}
				</button>
			</div>
		</section>
	);
}
