import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useAurocodePassPromo } from "@/hooks/useAurocodePassPromo"
import { AurocodePassCard, AurocodePassWelcomeCallout } from "../AurocodePassCard"

vi.mock("@/hooks/useAurocodePassPromo", async (importOriginal) => {
	const actual = await importOriginal()
	return {
		...(actual as Record<string, unknown>),
		useAurocodePassPromo: vi.fn(),
	}
})

const mockPromo = (overrides: Partial<ReturnType<typeof useAurocodePassPromo>> = {}) => {
	vi.mocked(useAurocodePassPromo).mockReturnValue({
		isAurocodePassEnabled: true,
		isUsingAurocodePass: false,
		subscribeUrl: "https://app.aurocode.bot/onboarding/individual-plan",
		manageSubscriptionUrl: "https://app.aurocode.bot/dashboard/subscription",
		openSubscribePage: vi.fn(),
		openManageSubscriptionPage: vi.fn(),
		selectAurocodePassProvider: vi.fn(),
		switchToAurocodePassProvider: vi.fn(),
		...overrides,
	})
}

describe("AurocodePassCard", () => {
	beforeEach(() => {
		vi.clearAllMocks()
	})

	it("renders nothing when AurocodePass promotions are disabled", () => {
		mockPromo({ isAurocodePassEnabled: false })
		render(<AurocodePassCard />)
		expect(screen.queryByTestId("aurocode-pass-card")).not.toBeInTheDocument()
	})

	it("promotes AurocodePass when the user is not on the AurocodePass provider", () => {
		mockPromo()
		render(<AurocodePassCard />)
		expect(screen.getByText("Get AurocodePass")).toBeInTheDocument()
		expect(screen.getByText("Use AurocodePass Provider")).toBeInTheDocument()
		expect(screen.queryByText("Manage Subscription")).not.toBeInTheDocument()
	})

	it("switches to the AurocodePass provider on click", () => {
		const switchToAurocodePassProvider = vi.fn().mockResolvedValue(undefined)
		mockPromo({ switchToAurocodePassProvider })
		render(<AurocodePassCard />)
		fireEvent.click(screen.getByText("Use AurocodePass Provider"))
		expect(switchToAurocodePassProvider).toHaveBeenCalledTimes(1)
	})

	it("links to subscription management when already using AurocodePass", () => {
		mockPromo({ isUsingAurocodePass: true })
		render(<AurocodePassCard />)
		expect(screen.getByText("Manage Subscription")).toBeInTheDocument()
		expect(screen.queryByText("Get AurocodePass")).not.toBeInTheDocument()
	})
})

describe("AurocodePassWelcomeCallout", () => {
	beforeEach(() => {
		vi.clearAllMocks()
	})

	it("renders nothing when AurocodePass promotions are disabled", () => {
		mockPromo({ isAurocodePassEnabled: false })
		render(<AurocodePassWelcomeCallout />)
		expect(screen.queryByTestId("aurocode-pass-welcome-callout")).not.toBeInTheDocument()
	})

	it("mentions AurocodePass when promotions are enabled", () => {
		mockPromo()
		render(<AurocodePassWelcomeCallout />)
		expect(screen.getByTestId("aurocode-pass-welcome-callout")).toHaveTextContent("AurocodePass")
	})
})
