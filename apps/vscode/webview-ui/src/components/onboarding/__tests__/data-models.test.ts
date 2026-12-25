import type { OnboardingModel, OnboardingModelGroup } from "@shared/aurocode/onboarding"
import { describe, expect, it } from "vitest"
import {
	AUROCODEPASS_GROUP,
	getAurocodeUIOnboardingGroups,
	getOnboardingGroupDisplayName,
	getRecommendedModelsData,
} from "../data-models"

function model(id: string, group: string): OnboardingModel {
	return {
		id,
		name: id,
		group,
		badge: "",
		score: 0,
		latency: 0,
		info: undefined,
	} as OnboardingModel
}

function groupOf(models: OnboardingModel[]): OnboardingModelGroup {
	return { models } as OnboardingModelGroup
}

describe("getAurocodeUIOnboardingGroups", () => {
	it("buckets AurocodePass models into the aurocodePass group", () => {
		const result = getAurocodeUIOnboardingGroups(
			groupOf([
				model("aurocode-pass/glm-5.2", AUROCODEPASS_GROUP),
				model("free-model", "free"),
				model("anthropic/claude", "frontier"),
				model("z-ai/glm", "open source"),
			]),
		)

		expect(result.aurocodePass).toHaveLength(1)
		expect(result.aurocodePass[0].group).toBe(AUROCODEPASS_GROUP)
		expect(result.aurocodePass[0].models.map((m) => m.id)).toEqual(["aurocode-pass/glm-5.2"])
		expect(result.free[0].models.map((m) => m.id)).toEqual(["free-model"])
		expect(result.power.flatMap((g) => g.models.map((m) => m.id))).toEqual(["anthropic/claude", "z-ai/glm"])
	})

	it("does not bucket aurocode-pass ids without a AurocodePass group label", () => {
		const result = getAurocodeUIOnboardingGroups(groupOf([model("aurocode-pass/glm-5.2", "frontier")]))

		expect(result.aurocodePass).toEqual([])
	})

	it("returns an empty aurocodePass group when no AurocodePass models are present", () => {
		const result = getAurocodeUIOnboardingGroups(groupOf([model("free-model", "free")]))
		expect(result.aurocodePass).toEqual([])
	})
})

describe("getRecommendedModelsData", () => {
	it("includes AurocodePass-only responses without depending on feature-flag timing", () => {
		const result = getRecommendedModelsData({
			recommended: [],
			free: [],
			aurocodePass: [{ id: "aurocode-pass/glm-5.2", name: "GLM 5.1", description: "", tags: [] }],
		})

		expect(result?.aurocodePass.map((model) => model.id)).toEqual(["aurocode-pass/glm-5.2"])
	})

	it("keeps classic recommended/free responses and AurocodePass responses", () => {
		const result = getRecommendedModelsData({
			recommended: [{ id: "anthropic/claude", name: "Claude", description: "", tags: [] }],
			free: [{ id: "free-model", name: "Free", description: "", tags: [] }],
			aurocodePass: [{ id: "aurocode-pass/glm-5.2", name: "GLM 5.1", description: "", tags: [] }],
		})

		expect(result?.recommended.map((model) => model.id)).toEqual(["anthropic/claude"])
		expect(result?.free.map((model) => model.id)).toEqual(["free-model"])
		expect(result?.aurocodePass.map((model) => model.id)).toEqual(["aurocode-pass/glm-5.2"])
	})

	it("returns undefined when every recommended bucket is empty", () => {
		const result = getRecommendedModelsData({ recommended: [], free: [], aurocodePass: [] })

		expect(result).toBeUndefined()
	})
})

describe("onboarding display labels", () => {
	it("renders the canonical AurocodePass group as a user-facing product name", () => {
		expect(getOnboardingGroupDisplayName(AUROCODEPASS_GROUP)).toBe("AurocodePass")
		expect(getOnboardingGroupDisplayName("frontier")).toBe("frontier")
	})
})
