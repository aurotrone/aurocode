import { getAurocodeEnvironmentConfig } from "@aurocode/shared";
import { buildAurocodeClientHeaders } from "../providers/aurocode-client-headers";
import type { ModelInfo } from "./types";

export interface AurocodeRecommendedModelEntry {
	id: string;
	name?: string;
	description?: string;
	tags?: string[];
}

export interface AurocodeRecommendedModelsPayload {
	recommended?: AurocodeRecommendedModelEntry[];
	aurocodePass?: AurocodeRecommendedModelEntry[];
	free?: AurocodeRecommendedModelEntry[];
	aurocodeCloud?: AurocodeRecommendedModelEntry[];
}

type ModelCapabilities = Pick<
	ModelInfo,
	| "contextWindow"
	| "maxInputTokens"
	| "maxTokens"
	| "capabilities"
	| "reasoningOptions"
	| "pricing"
>;

const AUROCODE_PASS_PROVIDER_ID = "aurocode-pass";
const AUROCODE_PROVIDER_ID = "aurocode";

const AUROCODE_PASS_MODEL_DEFAULTS = {
	contextWindow: 128_000,
	maxInputTokens: 128_000,
	maxTokens: 8_192,
	capabilities: ["tools", "reasoning", "temperature"],
	pricing: {
		input: 0,
		output: 0,
		cacheRead: 0,
		cacheWrite: 0,
	},
} as const satisfies ModelCapabilities;

function findModelBySlug(
	entry: AurocodeRecommendedModelEntry,
	modelsByName: Record<string, ModelInfo>,
): ModelInfo | undefined {
	const modelSlug = entry.id.split("/").at(-1) ?? entry.id;

	return modelsByName[modelSlug];
}

// Aurocode-Pass models have only the model name (and not the lab),
// so we need to look-up using glm-5.2 instead of aurocode-pass/glm-5.2
function buildModelsNameMap(
	openrouterModels: Record<string, ModelInfo>,
): Record<string, ModelInfo> {
	const nameMap: Record<string, ModelInfo> = {};

	for (const model of Object.values(openrouterModels)) {
		const modelSlugWithoutProvider = model.id.split("/").at(-1) ?? model.id;

		nameMap[modelSlugWithoutProvider] = model;
	}

	return nameMap;
}

/**
 * Builds the aurocode/aurocode-pass catalogs from the recommended-models payload,
 * borrowing each entry's capabilities from the models.dev catalog. OpenRouter
 * is the source of truth; Vercel AI Gateway is consulted only for entries
 * OpenRouter doesn't list at all, since Aurocode's backend also routes
 * Vercel-only models (e.g. free promotions).
 */
export function normalizeAurocodeRecommendedProviderModels(
	payload: AurocodeRecommendedModelsPayload,
	providerModels: Record<string, Record<string, ModelInfo>>,
	options: { includeAurocodeCloudModels?: boolean } = {},
): Record<string, Record<string, ModelInfo>> {
	const aurocodePass = payload.aurocodePass ?? [];
	const models: Record<string, ModelInfo> = {};
	const aurocodeModels: Record<string, ModelInfo> = {};
	const openRouterModels = providerModels.openrouter ?? {};
	const openRouterModelsByName = buildModelsNameMap(openRouterModels);
	const vercelModels = providerModels["vercel-ai-gateway"] ?? {};
	const vercelModelsByName = buildModelsNameMap(vercelModels);

	aurocodePass.forEach((entry) => {
		const capabilities =
			findModelBySlug(entry, openRouterModelsByName) ??
			findModelBySlug(entry, vercelModelsByName) ??
			AUROCODE_PASS_MODEL_DEFAULTS;

		models[entry.id] = {
			// We should use the OR name, unless there is not one (like when using defaults)
			name: entry.name,
			...capabilities,
			pricing: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			id: entry.id,
			description: entry.description,
		};
	});

	const addAurocodeModel = (
		entry: AurocodeRecommendedModelEntry,
		includeInAurocodePass: boolean,
	) => {
		const capabilities =
			openRouterModels[entry.id] ??
			findModelBySlug(entry, openRouterModelsByName) ??
			vercelModels[entry.id] ??
			findModelBySlug(entry, vercelModelsByName) ??
			AUROCODE_PASS_MODEL_DEFAULTS;
		// The recommended-models endpoint only sends slug-like names (e.g.
		// "deepseek-v4-flash"), so prefer the OpenRouter catalog's display name
		// for every free entry. Without this, the free overlay overwrites the
		// nice OpenRouter names in the merged aurocode/aurocode-pass catalogs and the
		// pickers end up rendering raw model ids for the Free section.
		const entryName =
			capabilities.name?.trim() || entry.name?.trim() || entry.id;
		// The feed bucket determines free access, regardless of the ID namespace.
		// Keep this visible even when a client has no featured-tier metadata.
		const name =
			!includeInAurocodePass || /\(free\)$/i.test(entryName)
				? entryName
				: `${entryName} (free)`;

		const modelInfo = {
			...capabilities,
			name,
			id: entry.id,
			description: entry.description,
		};

		aurocodeModels[entry.id] = {
			...modelInfo,
			pricing: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
		};

		if (!includeInAurocodePass || models[entry.id]) {
			return;
		}

		models[entry.id] = {
			...modelInfo,
			pricing: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
		};
	};

	(payload.free ?? []).forEach((entry) => {
		addAurocodeModel(entry, true);
	});
	if (options.includeAurocodeCloudModels) {
		(payload.aurocodeCloud ?? []).forEach((entry) => {
			addAurocodeModel(entry, false);
		});
	}

	const result: Record<string, Record<string, ModelInfo>> = {};
	if (Object.keys(aurocodeModels).length > 0) {
		result[AUROCODE_PROVIDER_ID] = aurocodeModels;
	}
	if (aurocodePass.length > 0) {
		result[AUROCODE_PASS_PROVIDER_ID] = models;
	}
	return result;
}

export async function fetchAurocodeRecommendedModelsPayload(
	fetcher: typeof fetch = fetch,
): Promise<AurocodeRecommendedModelsPayload> {
	const url = `${getAurocodeEnvironmentConfig().apiBaseUrl}/api/v1/ai/aurocode/recommended-models`;
	const response = await fetcher(url, { headers: buildAurocodeClientHeaders() });
	if (!response.ok) {
		throw new Error(
			`Failed to load Aurocode recommended models from ${url}: HTTP ${response.status}`,
		);
	}

	return (await response.json()) as AurocodeRecommendedModelsPayload;
}

export async function fetchAurocodeRecommendedProviderModels(
	fetcher: typeof fetch = fetch,
	providerModels: Record<string, Record<string, ModelInfo>>,
): Promise<Record<string, Record<string, ModelInfo>>> {
	const payload = await fetchAurocodeRecommendedModelsPayload(fetcher);
	return normalizeAurocodeRecommendedProviderModels(payload, providerModels);
}
