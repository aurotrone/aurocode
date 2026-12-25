import { EmptyRequest } from "@shared/proto/aurocode/common"
import { AurocodeRecommendedModel, AurocodeRecommendedModelsResponse } from "@shared/proto/aurocode/models"
import type { Controller } from "../index"
import { refreshAurocodeRecommendedModels } from "./refreshAurocodeRecommendedModels"

export async function refreshAurocodeRecommendedModelsRpc(
	_controller: Controller,
	_request: EmptyRequest,
): Promise<AurocodeRecommendedModelsResponse> {
	const models = await refreshAurocodeRecommendedModels()
	return AurocodeRecommendedModelsResponse.create({
		recommended: models.recommended.map((model) =>
			AurocodeRecommendedModel.create({
				id: model.id,
				name: model.name,
				description: model.description,
				tags: model.tags,
			}),
		),
		free: models.free.map((model) =>
			AurocodeRecommendedModel.create({
				id: model.id,
				name: model.name,
				description: model.description,
				tags: model.tags,
			}),
		),
		aurocodePass: (models.aurocodePass ?? []).map((model) =>
			AurocodeRecommendedModel.create({
				id: model.id,
				name: model.name,
				description: model.description,
				tags: model.tags,
			}),
		),
		aurocodeCloud: (models.aurocodeCloud ?? []).map((model) =>
			AurocodeRecommendedModel.create({
				id: model.id,
				name: model.name,
				description: model.description,
				tags: model.tags,
			}),
		),
	})
}
