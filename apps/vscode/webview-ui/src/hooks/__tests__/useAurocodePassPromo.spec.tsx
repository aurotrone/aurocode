import { renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useApiConfigurationHandlers } from "@/components/settings/utils/useApiConfigurationHandlers"
import { useAurocodeAuth } from "@/context/AurocodeAuthContext"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { useAurocodePassPromo } from "../useAurocodePassPromo"

vi.mock("@/context/ExtensionStateContext", () => ({
	useExtensionState: vi.fn(),
}))

vi.mock("@/context/AurocodeAuthContext", () => ({
	useAurocodeAuth: vi.fn(),
}))

vi.mock("@/components/settings/utils/useApiConfigurationHandlers", () => ({
	useApiConfigurationHandlers: vi.fn(),
}))

vi.mock("@/services/grpc-client", () => ({
	UiServiceClient: {
		openUrl: vi.fn(() => Promise.resolve({})),
	},
}))

const mockNavigateToSettings = vi.fn()
const mockHandleModeFieldChange = vi.fn(() => Promise.resolve())

const mockExtensionState = (overrides: Record<string, unknown> = {}) => {
	vi.mocked(useExtensionState).mockReturnValue({
		apiConfiguration: { planModeApiProvider: "anthropic", actModeApiProvider: "anthropic" },
		environment: "production",
		navigateToSettings: mockNavigateToSettings,
		remoteConfigSettings: undefined,
		mode: "act",
		planActSeparateModelsSetting: false,
		...overrides,
	} as any)
}

describe("useAurocodePassPromo", () => {
	beforeEach(() => {
		vi.clearAllMocks()
		vi.mocked(useAurocodeAuth).mockReturnValue({ aurocodeUser: null } as any)
		vi.mocked(useApiConfigurationHandlers).mockReturnValue({
			handleModeFieldChange: mockHandleModeFieldChange,
		} as any)
		mockExtensionState()
	})

	it("is enabled when no remote config restricts providers", () => {
		const { result } = renderHook(() => useAurocodePassPromo())
		expect(result.current.isAurocodePassEnabled).toBe(true)
	})

	it.each(["paused", "warning", "removed"] as const)("is disabled in the %s stage", (stage) => {
		mockExtensionState({ aurocodeProviderStage: { stage } })
		const { result } = renderHook(() => useAurocodePassPromo())
		expect(result.current.isAurocodePassEnabled).toBe(false)
	})

	it("is disabled in self-hosted mode", () => {
		mockExtensionState({ environment: "selfHosted" })
		const { result } = renderHook(() => useAurocodePassPromo())
		expect(result.current.isAurocodePassEnabled).toBe(false)
	})

	it("is disabled when the environment is unknown", () => {
		mockExtensionState({ environment: undefined })
		const { result } = renderHook(() => useAurocodePassPromo())
		expect(result.current.isAurocodePassEnabled).toBe(false)
	})

	it("is disabled when the org remote config excludes aurocode-pass", () => {
		mockExtensionState({ remoteConfigSettings: { remoteConfiguredProviders: ["anthropic", "openrouter"] } })
		const { result } = renderHook(() => useAurocodePassPromo())
		expect(result.current.isAurocodePassEnabled).toBe(false)
	})

	it("stays enabled when the org remote config includes aurocode-pass", () => {
		mockExtensionState({ remoteConfigSettings: { remoteConfiguredProviders: ["anthropic", "aurocode-pass"] } })
		const { result } = renderHook(() => useAurocodePassPromo())
		expect(result.current.isAurocodePassEnabled).toBe(true)
	})

	it("detects when either mode already uses the AurocodePass provider", () => {
		mockExtensionState({
			apiConfiguration: { planModeApiProvider: "aurocode-pass", actModeApiProvider: "anthropic" },
		})
		const { result } = renderHook(() => useAurocodePassPromo())
		expect(result.current.isUsingAurocodePass).toBe(true)
	})

	it("only reflects the current mode's provider when plan/act use separate models", () => {
		mockExtensionState({
			apiConfiguration: { planModeApiProvider: "aurocode-pass", actModeApiProvider: "anthropic" },
			planActSeparateModelsSetting: true,
			mode: "act",
		})
		const { result: actResult } = renderHook(() => useAurocodePassPromo())
		expect(actResult.current.isUsingAurocodePass).toBe(false)

		mockExtensionState({
			apiConfiguration: { planModeApiProvider: "aurocode-pass", actModeApiProvider: "anthropic" },
			planActSeparateModelsSetting: true,
			mode: "plan",
		})
		const { result: planResult } = renderHook(() => useAurocodePassPromo())
		expect(planResult.current.isUsingAurocodePass).toBe(true)
	})

	it("switches provider mode-aware and navigates to API settings on success", async () => {
		const { result } = renderHook(() => useAurocodePassPromo())
		await result.current.switchToAurocodePassProvider()
		// handleModeFieldChange only touches the current mode when plan/act use
		// separate models, so the other mode's provider is never overwritten.
		expect(mockHandleModeFieldChange).toHaveBeenCalledWith(
			{ plan: "planModeApiProvider", act: "actModeApiProvider" },
			"aurocode-pass",
			"act",
		)
		expect(mockNavigateToSettings).toHaveBeenCalledWith("api-config")
	})

	it("passes the current plan mode to the provider update", async () => {
		mockExtensionState({ mode: "plan" })
		const { result } = renderHook(() => useAurocodePassPromo())
		await result.current.switchToAurocodePassProvider()
		expect(mockHandleModeFieldChange).toHaveBeenCalledWith(
			{ plan: "planModeApiProvider", act: "actModeApiProvider" },
			"aurocode-pass",
			"plan",
		)
	})

	it("does not navigate to settings when the provider update fails", async () => {
		mockHandleModeFieldChange.mockRejectedValueOnce(new Error("update failed"))
		const { result } = renderHook(() => useAurocodePassPromo())
		await result.current.switchToAurocodePassProvider()
		expect(mockNavigateToSettings).not.toHaveBeenCalled()
	})

	it("reports selection success and failure via the returned promise", async () => {
		const { result } = renderHook(() => useAurocodePassPromo())
		await expect(result.current.selectAurocodePassProvider()).resolves.toBe(true)
		mockHandleModeFieldChange.mockRejectedValueOnce(new Error("update failed"))
		await expect(result.current.selectAurocodePassProvider()).resolves.toBe(false)
	})
})
