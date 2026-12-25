import { useCallback, useMemo } from "react"
import { buildAurocodePassSubscribeUrl, buildAurocodePassSubscriptionPageUrl } from "@/components/onboarding/aurocodePassSubscribe"
import { useApiConfigurationHandlers } from "@/components/settings/utils/useApiConfigurationHandlers"
import { useAurocodeAuth } from "@/context/AurocodeAuthContext"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { useAurocodeProviderCapabilities } from "@/hooks/useAurocodeProviderCapabilities"
import { UiServiceClient } from "@/services/grpc-client"

export const AUROCODE_PASS_PROVIDER_ID = "aurocode-pass"

/**
 * Shared state + actions for the AurocodePass promotional surfaces (home banner,
 * account page card, settings provider hint). Promotions are hidden in
 * self-hosted mode (AurocodePass is a cloud subscription) and behind org
 * remote-config provider allowlists so they never offer a provider the
 * organization disallows.
 */
export function useAurocodePassPromo() {
	const { apiConfiguration, environment, navigateToSettings, remoteConfigSettings, mode, planActSeparateModelsSetting } =
		useExtensionState()
	const { canSignUp } = useAurocodeProviderCapabilities()
	const { aurocodeUser } = useAurocodeAuth()
	const { handleModeFieldChange } = useApiConfigurationHandlers()

	const isSelfHostedOrUnknown = !environment || environment === "selfHosted"
	const remoteProviders: string[] = remoteConfigSettings?.remoteConfiguredProviders || []
	const isBlockedByRemoteConfig = remoteProviders.length > 0 && !remoteProviders.includes(AUROCODE_PASS_PROVIDER_ID)
	const isAurocodePassEnabled = !isSelfHostedOrUnknown && !isBlockedByRemoteConfig && canSignUp

	// Mirrors the switch action's scope: with separate plan/act models the
	// promos only affect (and therefore only reflect) the current mode.
	const currentModeProvider = mode === "plan" ? apiConfiguration?.planModeApiProvider : apiConfiguration?.actModeApiProvider
	const isUsingAurocodePass = planActSeparateModelsSetting
		? currentModeProvider === AUROCODE_PASS_PROVIDER_ID
		: apiConfiguration?.planModeApiProvider === AUROCODE_PASS_PROVIDER_ID ||
			apiConfiguration?.actModeApiProvider === AUROCODE_PASS_PROVIDER_ID

	const subscribeUrl = useMemo(() => buildAurocodePassSubscribeUrl(aurocodeUser?.appBaseUrl), [aurocodeUser?.appBaseUrl])
	const manageSubscriptionUrl = useMemo(() => buildAurocodePassSubscriptionPageUrl(aurocodeUser?.appBaseUrl), [aurocodeUser?.appBaseUrl])

	const openSubscribePage = useCallback(() => {
		UiServiceClient.openUrl({ value: subscribeUrl }).catch((err) =>
			console.error("Failed to open AurocodePass subscribe page:", err),
		)
	}, [subscribeUrl])

	const openManageSubscriptionPage = useCallback(() => {
		UiServiceClient.openUrl({ value: manageSubscriptionUrl }).catch((err) =>
			console.error("Failed to open AurocodePass subscription page:", err),
		)
	}, [manageSubscriptionUrl])

	// Selects AurocodePass without navigating (for surfaces that already show the
	// provider settings inline). Mirrors the provider dropdown: updates both
	// modes, or only the current mode when plan/act use separate models, so the
	// other mode's provider is never silently overwritten. Returns whether the
	// provider update actually succeeded.
	const selectAurocodePassProvider = useCallback(async (): Promise<boolean> => {
		try {
			await handleModeFieldChange({ plan: "planModeApiProvider", act: "actModeApiProvider" }, AUROCODE_PASS_PROVIDER_ID, mode)
			return true
		} catch (error) {
			console.error("Failed to switch to AurocodePass provider:", error)
			return false
		}
	}, [handleModeFieldChange, mode])

	// Selects AurocodePass for both modes and lands the user on the provider
	// settings so they can pick a model / sign in. Only navigates when the
	// provider update succeeded, so a failure doesn't strand the user on the
	// settings page with their old provider still selected.
	const switchToAurocodePassProvider = useCallback(async () => {
		if (await selectAurocodePassProvider()) {
			navigateToSettings("api-config")
		}
	}, [selectAurocodePassProvider, navigateToSettings])

	return {
		isAurocodePassEnabled,
		isUsingAurocodePass,
		subscribeUrl,
		manageSubscriptionUrl,
		openSubscribePage,
		openManageSubscriptionPage,
		selectAurocodePassProvider,
		switchToAurocodePassProvider,
	}
}
