import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { AccountWelcomeView } from "../AccountWelcomeView"

vi.mock("@/context/ExtensionStateContext", () => ({ useExtensionState: vi.fn() }))
vi.mock("@/context/AurocodeAuthContext", () => ({
	useAurocodeSignIn: () => ({ isLoginLoading: false, authStatusMessage: null, handleSignIn: vi.fn() }),
}))
vi.mock("../AurocodePassCard", () => ({ AurocodePassWelcomeCallout: () => null }))

function renderWith(stage?: "paused") {
	vi.mocked(useExtensionState).mockReturnValue({
		aurocodeProviderStage: stage && { stage },
		environment: "production",
	} as never)
	render(<AccountWelcomeView />)
}

describe("AccountWelcomeView", () => {
	it("offers sign-up when the flag is off", () => {
		renderWith()
		expect(screen.getByText("Sign up with Aurocode")).toBeInTheDocument()
	})

	it("offers only sign-in once sign-ups are paused", () => {
		renderWith("paused")
		expect(screen.getByText("Sign in to Aurocode")).toBeInTheDocument()
		expect(screen.queryByText(/sign up/i)).not.toBeInTheDocument()
	})
})
