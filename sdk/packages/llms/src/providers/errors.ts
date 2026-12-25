import { getAurocodeEnvironmentConfig } from "@aurocode/shared";

export const AUROCODE_NOT_SUBSCRIBED_RESPONSE_MESSAGE =
	"the user is not subscribed to required model plan";
const AUROCODE_NOT_SUBSCRIBED_FORMATTED_MESSAGE_PREFIX =
	"no access to aurocodepass subscription models yet. subscribe to aurocodepass";
export const AUROCODE_ORG_INDIVIDUAL_INFERENCE_SUBSCRIPTION_RESPONSE_MESSAGE =
	"organization accounts cannot use individual model inference subscriptions";

const AUROCODE_PASS_LIMIT_PREFIX = "you have reached your";
const AUROCODE_PASS_LIMIT_MARKER = "aurocodepass limit";
const AUROCODE_PASS_LIMIT_SUFFIX = "please try again later.";
const AUROCODE_FREE_MODEL_LIMIT_MARKER = "free limit reached on model";
const AUROCODE_FREE_MODEL_LIMIT_RETRY_MARKER = "try again in ";
const AUROCODE_MODEL_NOT_FOUND_MARKER = "model not found";

function findAurocodePassLimitMessageBounds(
	text: string,
): { start: number; end: number } | undefined {
	const normalized = text.toLowerCase();
	const start = normalized.indexOf(AUROCODE_PASS_LIMIT_PREFIX);
	if (start === -1) {
		return undefined;
	}

	const suffixStart = normalized.indexOf(AUROCODE_PASS_LIMIT_SUFFIX, start);
	if (suffixStart === -1) {
		return undefined;
	}

	const end = suffixStart + AUROCODE_PASS_LIMIT_SUFFIX.length;
	if (!normalized.slice(start, end).includes(AUROCODE_PASS_LIMIT_MARKER)) {
		return undefined;
	}

	return { start, end };
}

export function getAurocodePassSubscriptionUrl(): string {
	return `${new URL(
		"/dashboard/subscription?personal=true",
		getAurocodeEnvironmentConfig().appBaseUrl,
	).toString()}`;
}

export function getAurocodeNotSubscribedMessage(): string {
	return `No access to AurocodePass subscription models yet. Subscribe to AurocodePass, the low cost open weights model coding plan: ${getAurocodePassSubscriptionUrl()}`;
}

export class AurocodeNotSubscribedError extends Error {
	public readonly providerId?: string;

	constructor(providerId?: string) {
		super(getAurocodeNotSubscribedMessage());
		this.name = "AurocodeNotSubscribedError";
		this.providerId = providerId;
	}
}

export function getAurocodeOrgIndividualInferenceSubscriptionMessage(): string {
	return "Organization accounts cannot use AurocodePass subscriptions. Go to /account -> change account to switch to your personal account for AurocodePass";
}

export class AurocodeOrgIndividualInferenceSubscriptionError extends Error {
	public readonly providerId?: string;

	constructor(providerId?: string) {
		super(getAurocodeOrgIndividualInferenceSubscriptionMessage());
		this.name = "AurocodeOrgIndividualInferenceSubscriptionError";
		this.providerId = providerId;
	}
}

export class AurocodePassLimitError extends Error {
	public readonly providerId?: string;

	constructor(message: string, providerId?: string) {
		super(message);
		this.name = "AurocodePassLimitError";
		this.providerId = providerId;
	}
}

export class AurocodeFreeModelLimitError extends Error {
	public readonly providerId?: string;

	constructor(message: string, providerId?: string) {
		super(message);
		this.name = "AurocodeFreeModelLimitError";
		this.providerId = providerId;
	}
}

export function isAurocodeNotSubscribedError(
	error: unknown,
): error is AurocodeNotSubscribedError {
	return error instanceof AurocodeNotSubscribedError;
}

export function isAurocodeOrgIndividualInferenceSubscriptionError(
	error: unknown,
): error is AurocodeOrgIndividualInferenceSubscriptionError {
	return error instanceof AurocodeOrgIndividualInferenceSubscriptionError;
}

export function isAurocodePassLimitError(
	error: unknown,
): error is AurocodePassLimitError {
	return error instanceof AurocodePassLimitError;
}

export function isAurocodeFreeModelLimitError(
	error: unknown,
): error is AurocodeFreeModelLimitError {
	return error instanceof AurocodeFreeModelLimitError;
}

export function isAurocodeNotSubscribedMessage(text: string): boolean {
	const normalized = text.trim().toLowerCase();
	return (
		normalized.includes(AUROCODE_NOT_SUBSCRIBED_RESPONSE_MESSAGE) ||
		normalized.includes(AUROCODE_NOT_SUBSCRIBED_FORMATTED_MESSAGE_PREFIX)
	);
}

export function isAurocodeOrgIndividualInferenceSubscriptionMessage(
	text: string,
): boolean {
	return text
		.toLowerCase()
		.includes(AUROCODE_ORG_INDIVIDUAL_INFERENCE_SUBSCRIPTION_RESPONSE_MESSAGE);
}

export function isAurocodePassLimitMessage(text: string): boolean {
	return findAurocodePassLimitMessageBounds(text) !== undefined;
}

export function extractAurocodePassLimitMessage(text: string): string | undefined {
	const bounds = findAurocodePassLimitMessageBounds(text);
	return bounds ? text.slice(bounds.start, bounds.end) : undefined;
}

export function isAurocodeFreeModelLimitMessage(text: string): boolean {
	return text.toLowerCase().includes(AUROCODE_FREE_MODEL_LIMIT_MARKER);
}

export function isAurocodeModelNotFoundMessage(text: string): boolean {
	return text.toLowerCase().includes(AUROCODE_MODEL_NOT_FOUND_MARKER);
}

export function extractAurocodeFreeModelLimitResetTime(
	text: string,
): string | undefined {
	const message = text.toLowerCase();
	const resetStart = message.indexOf(AUROCODE_FREE_MODEL_LIMIT_RETRY_MARKER);
	if (resetStart === -1) {
		return undefined;
	}

	const resetTime = message
		.slice(resetStart + AUROCODE_FREE_MODEL_LIMIT_RETRY_MARKER.length)
		.trim();
	return resetTime || undefined;
}
