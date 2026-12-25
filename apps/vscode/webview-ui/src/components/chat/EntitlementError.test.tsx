import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import EntitlementError from "./EntitlementError"

const mockAuth: { aurocodeUser: { appBaseUrl?: string } | null } = {
	aurocodeUser: null,
}

const mockCapabilities = { canPurchase: true }

vi.mock("@/context/AurocodeAuthContext", () => ({
	useAurocodeAuth: () => mockAuth,
}))

const navigateToSettings = vi.hoisted(() => vi.fn())
vi.mock("@/context/ExtensionStateContext", () => ({
	useExtensionState: () => ({ navigateToSettings }),
}))

vi.mock("@/hooks/useAurocodeProviderCapabilities", () => ({
	useAurocodeProviderCapabilities: () => mockCapabilities,
}))

const getSubscribeHref = () => screen.getByRole("link", { name: /get aurocodepass/i }).getAttribute("href")
const querySubscribeLink = () => screen.queryByRole("link", { name: /get aurocodepass/i })

describe("EntitlementError", () => {
	beforeEach(() => {
		vi.clearAllMocks()
		mockAuth.aurocodeUser = null
		mockCapabilities.canPurchase = true
	})

	it("offers no subscription once purchases stop", () => {
		mockCapabilities.canPurchase = false
		mockAuth.aurocodeUser = { appBaseUrl: "https://app.aurocode.bot" }
		const detail = "No access to AurocodePass subscription models yet. Subscribe to AurocodePass: https://app.aurocode.bot/x"
		render(<EntitlementError message={detail} />)
		expect(querySubscribeLink()).toBeNull()
		expect(screen.queryByText(detail)).toBeNull()
		expect(screen.queryByText(/subscribe to aurocodepass/i)).toBeNull()
		expect(
			screen.getByText("AurocodePass is no longer accepting new subscribers. Choose another provider to continue."),
		).toBeInTheDocument()
		fireEvent.click(screen.getByText("Open settings"))
		expect(navigateToSettings).toHaveBeenCalledWith("api-config")
		expect(screen.getByText("Retry Request")).toBeInTheDocument()
	})

	it("shows friendly copy with the backend detail as muted support text", () => {
		render(<EntitlementError message="Error 403: the user is not subscribed to required model plan" />)
		expect(screen.getByText("This model requires a AurocodePass subscription.")).toBeInTheDocument()
		expect(screen.getByText("Error 403: the user is not subscribed to required model plan")).toBeInTheDocument()
		expect(screen.queryByText("Open settings")).not.toBeInTheDocument()
	})

	it("omits the subscribe link when no usable app base URL is available", () => {
		render(<EntitlementError />)
		expect(querySubscribeLink()).toBeNull()

		mockAuth.aurocodeUser = {}
		render(<EntitlementError />)
		expect(querySubscribeLink()).toBeNull()

		mockAuth.aurocodeUser = { appBaseUrl: "not a valid url" }
		render(<EntitlementError />)
		expect(querySubscribeLink()).toBeNull()
	})

	it("builds the subscribe link from the authenticated user's app base URL", () => {
		mockAuth.aurocodeUser = { appBaseUrl: "https://staging-app.aurocode.bot" }
		const { unmount } = render(<EntitlementError />)
		expect(getSubscribeHref()).toBe("https://staging-app.aurocode.bot/dashboard/subscription?personal=true")
		unmount()

		mockAuth.aurocodeUser = {
			appBaseUrl: "https://proxy.enterprise.com/aurocode/app",
		}
		render(<EntitlementError />)
		expect(getSubscribeHref()).toBe("https://proxy.enterprise.com/aurocode/app/dashboard/subscription?personal=true")
	})

	it("uses the shared recovery handler when Retry Request is clicked", () => {
		const retryFailedRequest = vi.fn().mockResolvedValue(true)
		render(<EntitlementError retryFailedRequest={retryFailedRequest} />)
		// VSCodeButton has no ARIA role in jsdom; click by label text instead.
		fireEvent.click(screen.getByText("Retry Request"))
		expect(retryFailedRequest).toHaveBeenCalledTimes(1)
	})
})
