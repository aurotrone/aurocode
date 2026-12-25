import { type AurocodeProviderStage, aurocodeProviderStageTitle } from "@aurocode/shared/browser"

export {
	AUROCODE_CREDIT_PURCHASES_ENDED,
	AUROCODE_PASS_CLOSED,
	type AurocodeProviderStage,
	aurocodeProviderCapabilities,
	aurocodeProviderStageNotice,
	aurocodeProviderStageTitle,
	resolveAurocodeProviderStage,
} from "@aurocode/shared/browser"

/** The end of every removed-provider message. The webview matches it to add "Open settings". */
export const AUROCODE_PROVIDER_REMOVED_GUIDANCE = "Choose another provider to continue. Your tasks and settings are not affected."

/** The chat row for a task blocked after removal, led by the PostHog title when one is set. */
export function aurocodeProviderRemovedMessage(stage?: AurocodeProviderStage): string {
	return `${aurocodeProviderStageTitle("removed", stage)}. ${AUROCODE_PROVIDER_REMOVED_GUIDANCE}`
}

/** The message without a PostHog title. */
export const AUROCODE_PROVIDER_REMOVED_MESSAGE = aurocodeProviderRemovedMessage()
