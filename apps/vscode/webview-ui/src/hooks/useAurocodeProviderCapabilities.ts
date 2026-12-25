import { aurocodeProviderCapabilities } from "@shared/aurocode-provider-stage"
import { useExtensionState } from "@/context/ExtensionStateContext"

/** What the current Aurocode provider stage allows; see aurocodeProviderCapabilities. */
export function useAurocodeProviderCapabilities() {
	return aurocodeProviderCapabilities(useExtensionState().aurocodeProviderStage)
}
