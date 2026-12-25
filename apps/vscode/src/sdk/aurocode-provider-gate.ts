import { featureFlagsService } from "@/services/feature-flags"
import { aurocodeProviderCapabilities, aurocodeProviderRemovedMessage } from "@/shared/aurocode-provider-stage"
import { isAurocodeManagedProvider } from "@/shared/utils/aurocode"

export class AurocodeProviderRemovedError extends Error {
	constructor(stage = featureFlagsService.getAurocodeProviderStage()) {
		super(aurocodeProviderRemovedMessage(stage))
		this.name = "AurocodeProviderRemovedError"
	}
}

/** True once the provider stage reaches "removed" and the provider is Aurocode-managed. */
export function isAurocodeProviderRemoved(providerId: string | undefined): boolean {
	return (
		!aurocodeProviderCapabilities(featureFlagsService.getAurocodeProviderStage()).canUseAurocodeProvider &&
		isAurocodeManagedProvider(providerId)
	)
}

/** Chat text for a task that failed to start or resume. The removal notice is guidance, so it gets no prefix. */
export function taskErrorText(prefix: string, error: unknown): string {
	if (error instanceof AurocodeProviderRemovedError) {
		return error.message
	}
	return `${prefix}: ${error instanceof Error ? error.message : String(error)}`
}

export function assertAurocodeProviderAvailable(providerId: string | undefined): void {
	if (isAurocodeProviderRemoved(providerId)) {
		throw new AurocodeProviderRemovedError()
	}
}
