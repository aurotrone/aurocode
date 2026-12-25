import { describe, expect, it, vi } from "vitest"

vi.mock("@/services/grpc-client", () => ({
	UiServiceClient: {
		openUrl: vi.fn(() => Promise.resolve({})),
	},
}))

import { buildAurocodePassSubscribeUrl, buildAurocodePassSubscriptionPageUrl } from "../aurocodePassSubscribe"

describe("AurocodePass subscription URLs", () => {
	it("falls back to the default app base URL", () => {
		expect(buildAurocodePassSubscribeUrl(undefined)).toBe("https://app.aurocode.bot/onboarding/individual-plan")
		expect(buildAurocodePassSubscriptionPageUrl(undefined)).toBe("https://app.aurocode.bot/dashboard/subscription?personal=true")
	})

	it("preserves a path-prefixed app base URL", () => {
		expect(buildAurocodePassSubscribeUrl("https://proxy.example.com/aurocode")).toBe(
			"https://proxy.example.com/aurocode/onboarding/individual-plan",
		)
		expect(buildAurocodePassSubscriptionPageUrl("https://proxy.example.com/aurocode")).toBe(
			"https://proxy.example.com/aurocode/dashboard/subscription?personal=true",
		)
	})

	it("trims trailing slashes from the base URL", () => {
		expect(buildAurocodePassSubscribeUrl("https://app.aurocode.bot/")).toBe("https://app.aurocode.bot/onboarding/individual-plan")
	})
})
