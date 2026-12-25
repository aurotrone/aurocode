import type { AurocodeProviderStage } from "@shared/aurocode-provider-stage"
import { render, screen } from "@testing-library/react"
import type { PropsWithChildren } from "react"
import { describe, expect, it, vi } from "vitest"
import App from "./App"
import { useExtensionState } from "./context/ExtensionStateContext"

vi.mock("./Providers", () => ({ Providers: ({ children }: PropsWithChildren) => <>{children}</> }))
vi.mock("./context/ExtensionStateContext", () => ({ useExtensionState: vi.fn() }))
vi.mock("./context/AurocodeAuthContext", () => ({ useAurocodeAuth: () => ({}) }))
vi.mock("./components/onboarding/OnboardingView", () => ({ default: () => <div>Original onboarding</div> }))
vi.mock("./components/onboarding/ProviderSetupView", () => ({ default: () => <div>Provider setup</div> }))
vi.mock("./components/onboarding/aurocodePassSubscribe", () => ({ openAurocodePassSubscriptionIfPending: vi.fn() }))

function renderOnboarding(aurocodeProviderStage?: AurocodeProviderStage) {
	vi.mocked(useExtensionState).mockReturnValue({
		didHydrateState: true,
		showWelcome: true,
		aurocodeProviderStage,
		hideAccount: vi.fn(),
	} as unknown as ReturnType<typeof useExtensionState>)
	render(<App />)
}

describe("App onboarding", () => {
	it("keeps original onboarding when the flag is off", () => {
		renderOnboarding()
		expect(screen.getByText("Original onboarding")).toBeInTheDocument()
	})

	it.each(["paused", "warning", "removed"] as const)("uses provider setup for %s stage", (stage) => {
		renderOnboarding({ stage })
		expect(screen.getByText("Provider setup")).toBeInTheDocument()
	})
})
