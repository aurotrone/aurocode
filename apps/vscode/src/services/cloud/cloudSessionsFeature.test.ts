import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test"

const state = { stage: undefined as { stage: string } | undefined, rollout: true, setting: true }

mock.module("@/services/feature-flags", () => ({
	featureFlagsService: {
		getAurocodeProviderStage: () => state.stage,
		getBooleanFlagEnabled: () => state.rollout,
	},
}))
mock.module("@/core/storage/StateManager", () => ({
	StateManager: { get: () => ({ getGlobalSettingsKey: () => state.setting }) },
}))

const { isCloudSessionsFeatureAvailable, isCloudSessionsFeatureEnabled } = await import("./cloudSessionsFeature")

describe("cloud sessions feature", () => {
	beforeEach(() => {
		state.stage = undefined
		delete process.env.AUROCODE_CLOUD_SESSIONS
	})
	afterEach(() => {
		delete process.env.AUROCODE_CLOUD_SESSIONS
	})

	it("stays available without a Aurocode provider stage", () => {
		expect(isCloudSessionsFeatureAvailable()).toBe(true)
		expect(isCloudSessionsFeatureEnabled()).toBe(true)
	})

	it("stops new cloud tasks in every Aurocode provider stage, even with the dev override", () => {
		process.env.AUROCODE_CLOUD_SESSIONS = "1"
		for (const stage of ["paused", "warning", "removed"]) {
			state.stage = { stage }
			expect(isCloudSessionsFeatureAvailable()).toBe(false)
			expect(isCloudSessionsFeatureEnabled()).toBe(false)
		}
	})
})
