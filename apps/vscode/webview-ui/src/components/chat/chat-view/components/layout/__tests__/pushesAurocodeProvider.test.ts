import { BannerActionType, type BannerCardData } from "@shared/aurocode/banner"
import { describe, expect, it } from "vitest"
import { pushesAurocodeProvider } from "../WelcomeSection"

const banner = (overrides: Partial<BannerCardData> = {}): BannerCardData => ({
	id: "b",
	title: "t",
	description: "d",
	...overrides,
})

describe("pushesAurocodeProvider", () => {
	it("keeps banners that only target signed-in users", () => {
		expect(pushesAurocodeProvider(banner({ isAurocodeUserOnly: true }))).toBe(false)
	})

	it("keeps banners that open settings for another provider", () => {
		expect(
			pushesAurocodeProvider(banner({ actions: [{ title: "x", action: BannerActionType.ShowApiSettings, arg: "openai" }] })),
		).toBe(false)
	})

	it.each([
		{ action: BannerActionType.ShowAccount },
		{ action: BannerActionType.SetModel, arg: "anthropic/claude" },
		{ action: BannerActionType.ShowApiSettings, arg: "aurocode" },
		{ action: BannerActionType.ShowApiSettings, arg: "aurocode-pass" },
	])("hides banners that push Aurocode ($action $arg)", (action) => {
		expect(pushesAurocodeProvider(banner({ actions: [{ title: "x", ...action }] }))).toBe(true)
	})
})
