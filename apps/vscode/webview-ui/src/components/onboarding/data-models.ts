import type { OnboardingModel, OnboardingModelGroup } from "@shared/aurocode/onboarding"
import type { AurocodeRecommendedModel, OpenRouterModelInfo } from "@shared/proto/aurocode/models"

export const AUROCODEPASS_GROUP = "aurocode-pass"

export interface RecommendedModelsData {
	recommended: AurocodeRecommendedModel[]
	free: AurocodeRecommendedModel[]
	aurocodePass: AurocodeRecommendedModel[]
}

type RecommendedModelsResponseLike = {
	recommended?: AurocodeRecommendedModel[]
	free?: AurocodeRecommendedModel[]
	aurocodePass?: AurocodeRecommendedModel[]
}

export function getRecommendedModelsData(response: RecommendedModelsResponseLike): RecommendedModelsData | undefined {
	const recommended = response.recommended ?? []
	const free = response.free ?? []
	const aurocodePass = response.aurocodePass ?? []

	if (recommended.length === 0 && free.length === 0 && aurocodePass.length === 0) {
		return undefined
	}

	return { recommended, free, aurocodePass }
}

export interface OnboardingModelsByGroup {
	aurocodePass: ModelGroup[]
	free: ModelGroup[]
	power: ModelGroup[]
}

interface ModelGroup {
	group: string
	models: OnboardingModel[]
}

function isAurocodePassOnboardingModel(model: OnboardingModel): boolean {
	return model.group === AUROCODEPASS_GROUP
}

export function getAurocodeUIOnboardingGroups(groupedModels: OnboardingModelGroup): OnboardingModelsByGroup {
	const { models } = groupedModels

	const aurocodePassModels = models.filter(isAurocodePassOnboardingModel)
	const freeModels = models.filter((m) => m.group === "free")
	const frontierModels = models.filter((m) => m.group === "frontier")
	const openSourceModels = models.filter((m) => m.group === "open source")

	return {
		aurocodePass: aurocodePassModels.length > 0 ? [{ group: AUROCODEPASS_GROUP, models: aurocodePassModels }] : [],
		free: freeModels.length > 0 ? [{ group: "free", models: freeModels }] : [],
		power: [
			...(frontierModels.length > 0 ? [{ group: "frontier", models: frontierModels }] : []),
			...(openSourceModels.length > 0 ? [{ group: "open source", models: openSourceModels }] : []),
		],
	}
}

export function getOnboardingGroupDisplayName(group: string): string {
	if (group === AUROCODEPASS_GROUP) {
		return "AurocodePass"
	}
	return group
}

export function getPriceRange(modelInfo: OpenRouterModelInfo): string {
	const prompt = Number(modelInfo.inputPrice ?? 0)
	const completion = Number(modelInfo.outputPrice ?? 0)
	const cost = prompt + completion
	if (cost === 0) {
		return "Free"
	}
	if (cost < 10) {
		return "$"
	}
	if (cost > 50) {
		return "$$$"
	}
	return "$$"
}

export function getCapabilities(modelInfo: OpenRouterModelInfo): string[] {
	const capabilities = new Set<string>()
	if (modelInfo.supportsImages) {
		capabilities.add("Images")
	}
	if (modelInfo.supportsPromptCache) {
		capabilities.add("Prompt Cache")
	}
	capabilities.add("Tools")
	return Array.from(capabilities)
}

export function getSpeedLabel(latency?: number): string {
	if (!latency) {
		return "Average"
	}
	if (latency < 1) {
		return "Instant"
	}
	if (latency < 2) {
		return "Fast"
	}
	if (latency > 5) {
		return "Slow"
	}

	return "Average"
}
