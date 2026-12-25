import { join } from "node:path";
import {
	type BasicLogger,
	type FeatureFlagsContext,
	FeatureFlagsService,
	type IFeatureFlagsProvider,
	type ITelemetryService,
	NoOpFeatureFlagsProvider,
	registerDisposable,
	resolveCoreDistinctId,
} from "@aurocode/core";
import {
	buildAurocodePostHogClient,
	PostHogFeatureFlagsProvider,
} from "@aurocode/core/services/feature-flags/posthog";
import { resolveAurocodeDataDir } from "@aurocode/shared/storage";

// Multivariate: the variant is the Aurocode provider stage (see aurocode-provider-stage.ts).
export const AUROCODE_PROVIDER_STAGE_FLAG = "cli-aurocode-provider-stage";

let cliFeatureFlagsContext: FeatureFlagsContext = { clientName: "aurocode-cli" };
let cliFeatureFlagsService: FeatureFlagsService | undefined;

const CLI_FEATURE_FLAGS_CACHE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

function resolveCliFeatureFlagsCachePath(): string {
	return join(resolveAurocodeDataDir(), "cache", "feature-flags.json");
}

function ensureCliDistinctId(): string {
	const distinctId = cliFeatureFlagsContext.distinctId?.trim();
	if (distinctId) {
		return distinctId;
	}
	const resolved = resolveCoreDistinctId();
	cliFeatureFlagsContext.distinctId = resolved;
	return resolved;
}

export function getCliFeatureFlagsContext(): FeatureFlagsContext {
	ensureCliDistinctId();
	return { ...cliFeatureFlagsContext };
}

/**
 * PostHog reports a failed fetch as an empty result. Throwing instead makes
 * FeatureFlagsService keep the last good flags rather than caching nothing.
 */
export function withCliFeatureFlags(
	provider: IFeatureFlagsProvider,
): IFeatureFlagsProvider {
	return {
		get enabled() {
			return provider.enabled;
		},
		getSettings: () => provider.getSettings(),
		getAllFlagsAndPayloads: async (options) => {
			const result = await provider.getAllFlagsAndPayloads({
				...options,
				flagKeys: [...(options.flagKeys ?? []), AUROCODE_PROVIDER_STAGE_FLAG],
			});
			if (provider.enabled && !Object.keys(result?.featureFlags ?? {}).length) {
				throw new Error("Feature flag fetch returned no flags");
			}
			return result;
		},
		dispose: () => provider.dispose(),
	};
}

export function getCliFeatureFlagsService(options?: {
	logger?: BasicLogger;
	telemetry?: ITelemetryService;
}): FeatureFlagsService {
	if (!cliFeatureFlagsService) {
		const apiKey = process.env.TELEMETRY_SERVICE_API_KEY;
		const provider =
			apiKey &&
			process.env.IS_TEST !== "true" &&
			process.env.E2E_TEST !== "true"
				? new PostHogFeatureFlagsProvider({
						client: buildAurocodePostHogClient(apiKey),
						config: {
							logger: options?.logger,
						},
					})
				: new NoOpFeatureFlagsProvider();

		cliFeatureFlagsService = new FeatureFlagsService({
			provider: withCliFeatureFlags(provider),
			telemetry: options?.telemetry,
			logger: options?.logger,
			context: getCliFeatureFlagsContext(),
			cacheFilePath: resolveCliFeatureFlagsCachePath(),
			persistentCacheMaxAgeMs: CLI_FEATURE_FLAGS_CACHE_MAX_AGE_MS,
		});
		registerDisposable(disposeCliFeatureFlagsService);
	}

	return cliFeatureFlagsService;
}

export function refreshCliFeatureFlagsInBackground(logger?: BasicLogger): void {
	const service = getCliFeatureFlagsService({ logger });
	void service.poll().catch((error) => {
		logger?.error?.("Error refreshing CLI feature flags", { error });
	});
}

export async function disposeCliFeatureFlagsService(): Promise<void> {
	if (!cliFeatureFlagsService) {
		return;
	}

	const current = cliFeatureFlagsService;
	cliFeatureFlagsService = undefined;
	await current.dispose();
}

export function setCliFeatureFlagsAccountContext(account: {
	id?: string;
	email?: string;
}): void {
	const accountId = account.id?.trim();
	cliFeatureFlagsContext = {
		...cliFeatureFlagsContext,
		...(accountId ? { distinctId: accountId, userId: accountId } : {}),
		...(account.email?.trim() ? { email: account.email.trim() } : {}),
	};
	cliFeatureFlagsService?.setContext(getCliFeatureFlagsContext());
}

export async function identifyFeatureFlagsAccount(
	account: { id?: string; email?: string },
	logger?: BasicLogger,
): Promise<void> {
	setCliFeatureFlagsAccountContext(account);

	if (!cliFeatureFlagsService) {
		return;
	}

	try {
		await cliFeatureFlagsService.poll();
	} catch (error) {
		logger?.error?.("Error polling CLI feature flags", { error });
	}
}
