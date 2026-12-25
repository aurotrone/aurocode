import {
	type AurocodeSubscriptionPlan,
	extractAurocodeFreeModelLimitResetTime,
	extractAurocodePassLimitMessage,
	getAurocodeOrgIndividualInferenceSubscriptionMessage,
	isAurocodeFreeModelLimitError,
	isAurocodeFreeModelLimitMessage,
	isAurocodeModelNotFoundMessage,
	isAurocodeNotSubscribedError,
	isAurocodeNotSubscribedMessage,
	isAurocodeOrgIndividualInferenceSubscriptionError,
	isAurocodeOrgIndividualInferenceSubscriptionMessage,
	isAurocodePassLimitError,
	isAurocodePassLimitMessage,
} from "@aurocode/core";

import { AUROCODE_PASS_CLOSED, getAurocodeEnvironmentConfig } from "@aurocode/shared";
import {
	CHOOSE_ANOTHER_PROVIDER,
	getAurocodeProviderCapabilities,
} from "./aurocode-provider-stage";

export { getAurocodeOrgIndividualInferenceSubscriptionMessage };

export function getCliSubscriptionUrl(): string {
	return new URL(
		`/dashboard/subscription?personal=true`,
		getAurocodeEnvironmentConfig().appBaseUrl,
	).toString();
}

export const CLI_AUROCODE_PASS_SUBSCRIBERS_ONLY_MESSAGE = `${AUROCODE_PASS_CLOSED} ${CHOOSE_ANOTHER_PROVIDER} to continue.`;

export function getCliNotSubscribedMessage(
	{ canPurchase } = getAurocodeProviderCapabilities(),
): string {
	if (!canPurchase) return CLI_AUROCODE_PASS_SUBSCRIBERS_ONLY_MESSAGE;
	return `No access to AurocodePass subscription models yet. Subscribe to AurocodePass, the low cost open weights model coding plan: ${getCliSubscriptionUrl()}`;
}

export function getCliAurocodePassLimitMessage(message: string): string {
	const detail = getAurocodePassLimitDetailMessage(message) ?? message.trim();
	const lines = [
		"AurocodePass limit reached",
		detail,
		"Switch to Aurocode usage-based billing and retry with the Aurocode provider.",
		"Interactive CLI: open the model selector with /model, choose Aurocode, then retry.",
		"Headless CLI: rerun with --provider aurocode.",
	];
	return lines.filter((line) => line.trim().length > 0).join("\n");
}

const AUROCODE_FREE_MODEL_PREFIX = "aurocode-free/";
const AUROCODE_FREE_PROMOTION_ENDED_HEADER = "Free model promotion ended";
const AUROCODE_FREE_MODEL_LIMIT_HEADER = "Daily free model limit reached";

export function getCliAurocodeFreePromotionEndedMessage(): string {
	return [
		AUROCODE_FREE_PROMOTION_ENDED_HEADER,
		"The free promotion for this model has ended and it is no longer available.",
		"Select another model to continue.",
		"Open the model selector with /model.",
	].join("\n");
}

export function getCliAurocodeFreeModelLimitMessage(message: string): string {
	const resetTime = extractAurocodeFreeModelLimitResetTime(message);
	return [
		AUROCODE_FREE_MODEL_LIMIT_HEADER,
		"You've reached today's free usage limit for this model.",
		resetTime
			? `Try again in ${resetTime} or select another model.`
			: "Try again later or select another model.",
		"Open the model selector with /model.",
	].join("\n");
}

export function getIndividualPlanFeatures(
	plans: AurocodeSubscriptionPlan[],
): string[] {
	const planWithFeatures = plans.find((plan) => plan.interval === "Monthly");

	return planWithFeatures?.features?.included ?? [];
}

function isFormattedAurocodePassSubscriptionMessage(message: string): boolean {
	const normalized = message.trim().toLowerCase();
	return (
		message.trim() === CLI_AUROCODE_PASS_SUBSCRIBERS_ONLY_MESSAGE ||
		(normalized.includes("no access to aurocodepass subscription models yet") &&
			normalized.includes("subscribe to aurocodepass"))
	);
}

export function isAurocodePassSubscriptionError(error: unknown): boolean {
	if (isAurocodeNotSubscribedError(error)) {
		return true;
	}
	if (error instanceof Error) {
		return (
			error.name === "AurocodeNotSubscribedError" ||
			isAurocodeNotSubscribedMessage(error.message) ||
			isFormattedAurocodePassSubscriptionMessage(error.message)
		);
	}
	return (
		typeof error === "string" &&
		(isAurocodeNotSubscribedMessage(error) ||
			isFormattedAurocodePassSubscriptionMessage(error))
	);
}

export function isAurocodeOrgIndividualInferenceSubscriptionErrorMessage(
	error: unknown,
): boolean {
	if (isAurocodeOrgIndividualInferenceSubscriptionError(error)) {
		return true;
	}
	if (error instanceof Error) {
		return (
			error.name === "AurocodeOrgIndividualInferenceSubscriptionError" ||
			isAurocodeOrgIndividualInferenceSubscriptionMessage(error.message) ||
			error.message === getAurocodeOrgIndividualInferenceSubscriptionMessage()
		);
	}
	return (
		typeof error === "string" &&
		(isAurocodeOrgIndividualInferenceSubscriptionMessage(error) ||
			error === getAurocodeOrgIndividualInferenceSubscriptionMessage())
	);
}

export function getAurocodePassLimitDetailMessage(
	error: unknown,
): string | undefined {
	return extractAurocodePassLimitMessage(
		error instanceof Error ? error.message : String(error),
	);
}

export function isAurocodePassLimitErrorMessage(error: unknown): boolean {
	if (isAurocodePassLimitError(error)) {
		return true;
	}
	if (error instanceof Error) {
		return (
			error.name === "AurocodePassLimitError" ||
			isAurocodePassLimitMessage(error.message)
		);
	}
	return typeof error === "string" && isAurocodePassLimitMessage(error);
}

// Detects that a deleted free model was requested: the backend answers "model
// not found" once a free promotion ends and the aurocode-free/ model is removed.
// The modelId gate keeps regular model-not-found errors on their generic path.
export function isAurocodeFreePromotionEndedErrorMessage(
	error: unknown,
	modelId?: string,
): boolean {
	const message =
		error instanceof Error
			? error.message
			: typeof error === "string"
				? error
				: "";
	if (
		message
			.toLowerCase()
			.includes(AUROCODE_FREE_PROMOTION_ENDED_HEADER.toLowerCase())
	) {
		return true;
	}
	if (!modelId?.startsWith(AUROCODE_FREE_MODEL_PREFIX)) {
		return false;
	}
	return isAurocodeModelNotFoundMessage(message);
}

export function isAurocodeFreeModelLimitErrorMessage(error: unknown): boolean {
	if (isAurocodeFreeModelLimitError(error)) {
		return true;
	}
	if (error instanceof Error) {
		return (
			error.name === "AurocodeFreeModelLimitError" ||
			isAurocodeFreeModelLimitMessage(error.message)
		);
	}
	return (
		typeof error === "string" &&
		(error
			.toLowerCase()
			.includes(AUROCODE_FREE_MODEL_LIMIT_HEADER.toLowerCase()) ||
			isAurocodeFreeModelLimitMessage(error))
	);
}

export function formatCliErrorMessage(
	error: unknown,
	options?: { modelId?: string },
): string {
	if (isAurocodePassSubscriptionError(error)) {
		return getCliNotSubscribedMessage();
	}
	if (isAurocodeOrgIndividualInferenceSubscriptionErrorMessage(error)) {
		return getAurocodeOrgIndividualInferenceSubscriptionMessage();
	}
	if (isAurocodePassLimitErrorMessage(error)) {
		return getCliAurocodePassLimitMessage(
			error instanceof Error ? error.message : String(error),
		);
	}
	if (isAurocodeFreeModelLimitErrorMessage(error)) {
		return getCliAurocodeFreeModelLimitMessage(
			error instanceof Error ? error.message : String(error),
		);
	}
	if (isAurocodeFreePromotionEndedErrorMessage(error, options?.modelId)) {
		return getCliAurocodeFreePromotionEndedMessage();
	}
	if (error instanceof Error) {
		return error.message;
	}
	return String(error);
}
