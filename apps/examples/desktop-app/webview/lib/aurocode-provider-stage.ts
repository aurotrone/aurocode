import {
	type AurocodeProviderStage,
	aurocodeProviderCapabilities,
	aurocodeProviderStageTitle,
} from "@aurocode/shared/browser";

export {
	type AurocodeProviderStage,
	aurocodeProviderCapabilities,
	resolveAurocodeProviderStage,
} from "@aurocode/shared/browser";

export const AUROCODE_PROVIDER_STAGE_FLAG = "code-aurocode-provider-stage";

export function isAurocodeManagedProvider(provider: string | undefined): boolean {
	return provider === "aurocode" || provider === "aurocode-pass";
}

/** The end of every removed-provider message; the transcript matches on it. */
export const AUROCODE_PROVIDER_REMOVED_GUIDANCE =
	"Choose another provider to continue. Your conversations and settings are not affected.";

/** Led by the PostHog title when one is set, so it names the notice's date. */
export function aurocodeProviderRemovedMessage(
	state?: AurocodeProviderStage,
): string {
	return `${aurocodeProviderStageTitle("removed", state)}. ${AUROCODE_PROVIDER_REMOVED_GUIDANCE}`;
}

/** The message without a PostHog title. */
export const AUROCODE_PROVIDER_REMOVED_MESSAGE = aurocodeProviderRemovedMessage();

export class AurocodeProviderRemovedError extends Error {
	constructor(state?: AurocodeProviderStage) {
		super(aurocodeProviderRemovedMessage(state));
		this.name = "AurocodeProviderRemovedError";
	}
}

export function assertAurocodeProviderAvailable(
	state: AurocodeProviderStage | undefined,
	providerId: string | undefined,
): void {
	if (
		!aurocodeProviderCapabilities(state).canUseAurocodeProvider &&
		isAurocodeManagedProvider(providerId)
	) {
		throw new AurocodeProviderRemovedError(state);
	}
}
