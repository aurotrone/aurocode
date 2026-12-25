import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { useAurocodePassPromo } from "@/hooks/useAurocodePassPromo"
import { StateServiceClient } from "@/services/grpc-client"
import { clearSessionBannerDismissalsForTesting } from "@/utils/sessionBannerDismissals"
import { AurocodePassHint } from "../AurocodePassHint"
import { useApiConfigurationHandlers } from "../utils/useApiConfigurationHandlers"

vi.mock("@/hooks/useAurocodePassPromo", async (importOriginal) => {
	const actual = await importOriginal()
	return {
		...(actual as Record<string, unknown>),
		useAurocodePassPromo: vi.fn(),
	}
})

vi.mock("@/context/ExtensionStateContext", () => ({
	useExtensionState: vi.fn(),
}))

vi.mock("@/services/grpc-client", () => ({
	StateServiceClient: {
		dismissBanner: vi.fn(() => Promise.resolve({})),
	},
}))

vi.mock("../utils/useApiConfigurationHandlers", () => ({
	useApiConfigurationHandlers: vi.fn(),
}))

const mockHandleModeFieldChange = vi.fn(() => Promise.resolve())

const mockExtensionState = (overrides: Record<string, unknown> = {}) => {
	vi.mocked(useExtensionState).mockReturnValue({
		dismissedBanners: [],
		...overrides,
	} as any)
}

const mockPromo = (overrides: Partial<ReturnType<typeof useAurocodePassPromo>> = {}) => {
	vi.mocked(useAurocodePassPromo).mockReturnValue({
		isAurocodePassEnabled: true,
		...overrides,
	} as any)
}

describe("AurocodePassHint", () => {
	beforeEach(() => {
		vi.clearAllMocks()
		clearSessionBannerDismissalsForTesting()
		mockPromo()
		vi.mocked(useApiConfigurationHandlers).mockReturnValue({
			handleModeFieldChange: mockHandleModeFieldChange,
		} as any)
		mockExtensionState()
	})

	it("shows the hint for non-AurocodePass providers", () => {
		render(<AurocodePassHint currentMode="plan" selectedProvider="anthropic" />)
		expect(screen.getByTestId("aurocode-pass-settings-hint")).toBeInTheDocument()
	})

	it("selects the AurocodePass provider for the current mode when clicking Try it", () => {
		render(<AurocodePassHint currentMode="plan" selectedProvider="anthropic" />)
		fireEvent.click(screen.getByText("Try it"))
		expect(mockHandleModeFieldChange).toHaveBeenCalledWith(
			{ plan: "planModeApiProvider", act: "actModeApiProvider" },
			"aurocode-pass",
			"plan",
		)
	})

	it("hides the hint when AurocodePass promotions are disabled (self-hosted or org allowlist)", () => {
		mockPromo({ isAurocodePassEnabled: false })
		render(<AurocodePassHint currentMode="plan" selectedProvider="anthropic" />)
		expect(screen.queryByTestId("aurocode-pass-settings-hint")).not.toBeInTheDocument()
	})

	it("hides the hint when AurocodePass is already selected", () => {
		render(<AurocodePassHint currentMode="plan" selectedProvider="aurocode-pass" />)
		expect(screen.queryByTestId("aurocode-pass-settings-hint")).not.toBeInTheDocument()
	})

	it("hides the hint once dismissed and persists the dismissal", () => {
		render(<AurocodePassHint currentMode="plan" selectedProvider="anthropic" />)
		fireEvent.click(screen.getByLabelText("Dismiss AurocodePass hint"))
		expect(screen.queryByTestId("aurocode-pass-settings-hint")).not.toBeInTheDocument()
		expect(StateServiceClient.dismissBanner).toHaveBeenCalledWith({ value: "aurocode-pass-settings-hint-v1" })
	})

	it("stays hidden after a remount within the same session", () => {
		const { unmount } = render(<AurocodePassHint currentMode="plan" selectedProvider="anthropic" />)
		fireEvent.click(screen.getByLabelText("Dismiss AurocodePass hint"))
		unmount()
		// Remount before the persisted dismissal has synced back from the host
		render(<AurocodePassHint currentMode="plan" selectedProvider="anthropic" />)
		expect(screen.queryByTestId("aurocode-pass-settings-hint")).not.toBeInTheDocument()
	})

	it("stays hidden when a previous dismissal is in extension state", () => {
		mockExtensionState({ dismissedBanners: [{ bannerId: "aurocode-pass-settings-hint-v1", dismissedAt: 1 }] })
		render(<AurocodePassHint currentMode="plan" selectedProvider="anthropic" />)
		expect(screen.queryByTestId("aurocode-pass-settings-hint")).not.toBeInTheDocument()
	})
})
