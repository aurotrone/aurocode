import { isAurocodeNotSubscribedMessage } from "@aurocode/llms/browser";
import {
	AUROCODE_CREDIT_PURCHASES_ENDED,
	AUROCODE_PASS_CLOSED,
	type ProviderAuthInfo,
} from "@aurocode/shared/browser";
import {
	isCredentialFailure,
	resolveCredentialFailureHint,
} from "@/hooks/chat-session/helpers";
import {
	AUROCODE_PROVIDER_REMOVED_GUIDANCE,
	isAurocodeManagedProvider,
} from "@/lib/aurocode-provider-stage";

/** Error-role notice that is not a failure and is shown verbatim. */
export const HUB_INTERRUPTED_MESSAGE_KIND = "hub_interrupted";

export const AUROCODE_PASS_SUBSCRIBERS_ONLY_MESSAGE = `${AUROCODE_PASS_CLOSED} Choose another provider to continue.`;
export const AUROCODE_CREDIT_PURCHASES_ENDED_HINT = `${AUROCODE_CREDIT_PURCHASES_ENDED} Choose another provider to continue.`;

/** Errors only another provider fixes; the transcript adds an Open settings button. */
export function needsAnotherProvider(text: string): boolean {
	return (
		text.endsWith(AUROCODE_PROVIDER_REMOVED_GUIDANCE) ||
		text === AUROCODE_PASS_SUBSCRIBERS_ONLY_MESSAGE ||
		text.endsWith(AUROCODE_CREDIT_PURCHASES_ENDED_HINT)
	);
}

/** Swaps the SDK AurocodePass error, which links to the subscribe page, once purchases stop. */
export function withoutAurocodePassOffer(text: string, canPurchase: boolean) {
	return !canPurchase && isAurocodeNotSubscribedMessage(text)
		? AUROCODE_PASS_SUBSCRIBERS_ONLY_MESSAGE
		: text;
}

/** The same presentation for live failures and restored transcript errors. */
export function formatRunError(
	detail: string,
	providerId = "",
	providerAuth?: ProviderAuthInfo,
	canPurchase = true,
): string {
	// Guidance, not a failure: no "The run failed" prefix.
	const guidanceAt = detail.indexOf(AUROCODE_PROVIDER_REMOVED_GUIDANCE);
	if (guidanceAt >= 0) {
		// Drop prefixes such as "The run failed: ". The title (built-in or the
		// PostHog payload) leads the rest.
		return detail
			.slice(0, guidanceAt + AUROCODE_PROVIDER_REMOVED_GUIDANCE.length)
			.replace(/^(?:[\w ]+: )+/, "");
	}
	if (withoutAurocodePassOffer(detail, canPurchase) !== detail) {
		return AUROCODE_PASS_SUBSCRIBERS_ONLY_MESSAGE;
	}
	const description = detail.trim();
	const guidance = resolveCredentialFailureHint(providerId, providerAuth);
	const looksCredentialRelated =
		!description || isCredentialFailure(description);
	// The Aurocode API's 402 says `insufficient_credits` / "Not enough credits available".
	const outOfCredits =
		!canPurchase &&
		isAurocodeManagedProvider(providerId) &&
		/insufficient_credits|not enough credits/i.test(description) &&
		!description.includes(AUROCODE_CREDIT_PURCHASES_ENDED_HINT);
	const failure = description
		? description.startsWith("The run failed")
			? description
			: `The run failed: ${description}`
		: "The run failed before a response was produced.";
	return [
		// End the API's sentence before the hint that follows it.
		outOfCredits && !/[.!?]$/.test(failure) ? `${failure}.` : failure,
		looksCredentialRelated && !description.includes(guidance) ? guidance : "",
		outOfCredits ? AUROCODE_CREDIT_PURCHASES_ENDED_HINT : "",
	]
		.filter(Boolean)
		.join(" ");
}
