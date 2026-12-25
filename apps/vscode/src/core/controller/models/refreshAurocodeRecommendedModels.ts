import { FALLBACK_AUROCODE_RECOMMENDED_MODELS, fetchAurocodeRecommendedModels } from "@aurocode/core"
import { AurocodeEnv } from "@/config"
import { fetch } from "@/shared/net"

interface AurocodeRecommendedModelData {
	id: string
	name: string
	description: string
	tags: string[]
}

export interface AurocodeRecommendedModelsData {
	recommended: AurocodeRecommendedModelData[]
	free: AurocodeRecommendedModelData[]
	aurocodePass?: AurocodeRecommendedModelData[]
	aurocodeCloud?: AurocodeRecommendedModelData[]
}

const RECOMMENDED_MODELS_CACHE_TTL_MS = 60 * 60 * 1000

let pendingRefresh: Promise<AurocodeRecommendedModelsData> | null = null
let inMemoryCache: { data: AurocodeRecommendedModelsData; timestamp: number } | null = null

export async function refreshAurocodeRecommendedModels(): Promise<AurocodeRecommendedModelsData> {
	if (inMemoryCache && Date.now() - inMemoryCache.timestamp <= RECOMMENDED_MODELS_CACHE_TTL_MS) {
		return inMemoryCache.data
	}

	if (pendingRefresh) {
		return pendingRefresh
	}

	pendingRefresh = (async () => {
		try {
			return await fetchAndCacheAurocodeRecommendedModels()
		} finally {
			pendingRefresh = null
		}
	})()

	return pendingRefresh
}

/** The last successfully fetched list, without fetching; undefined before the first success. */
export function getCachedAurocodeRecommendedModels(): AurocodeRecommendedModelsData | undefined {
	return inMemoryCache?.data
}

export function resetAurocodeRecommendedModelsCacheForTests(): void {
	pendingRefresh = null
	inMemoryCache = null
}

function isFallbackRecommendedModels(data: AurocodeRecommendedModelsData): boolean {
	return JSON.stringify(data) === JSON.stringify(FALLBACK_AUROCODE_RECOMMENDED_MODELS)
}

async function fetchAndCacheAurocodeRecommendedModels(): Promise<AurocodeRecommendedModelsData> {
	// Delegate the actual HTTP fetch + response normalization + offline fallback
	// to the SDK so the CLI/JetBrains and the extension share one implementation.
	// We pass the proxy-aware fetch (per .aurocoderules/network.md) and the
	// extension's configured API base URL. On failure the SDK returns its own
	// fallback list.
	const result = await fetchAurocodeRecommendedModels({
		baseUrl: AurocodeEnv.config().apiBaseUrl,
		fetchImpl: fetch,
	})

	// Only pin a populated, non-fallback result in memory for the full TTL; a
	// transient failure (SDK returns a clone of its fallback) should be retried
	// next call.
	if ((result.recommended.length > 0 || result.free.length > 0) && !isFallbackRecommendedModels(result)) {
		inMemoryCache = { data: result, timestamp: Date.now() }
	}
	return result
}
