export const AUROCODE_ENVIRONMENT_ENV = "AUROCODE_ENVIRONMENT";
export const AUROCODE_ENVIRONMENT_OVERRIDE_ENV = "AUROCODE_ENVIRONMENT_OVERRIDE";

export type AurocodeEnvironment = "production" | "staging" | "local";

export interface AurocodeEnvironmentConfig {
	readonly environment: AurocodeEnvironment;
	readonly appBaseUrl: string;
	readonly apiBaseUrl: string;
	readonly mcpBaseUrl: string;
	readonly workOsClientId: string;
}

export const AUROCODE_ENVIRONMENTS: Readonly<
	Record<AurocodeEnvironment, AurocodeEnvironmentConfig>
> = {
	production: {
		environment: "production",
		appBaseUrl: "https://app.aurocode.bot",
		apiBaseUrl: "https://api.aurocode.bot",
		mcpBaseUrl: "https://api.aurocode.bot/v1/mcp",
		workOsClientId: "client_01K3A541FN8TA3EPPHTD2325AR",
	},
	staging: {
		environment: "staging",
		appBaseUrl: "https://staging-app.aurocode.bot",
		apiBaseUrl: "https://core-api.staging.int.aurocode.bot",
		mcpBaseUrl: "https://core-api.staging.int.aurocode.bot/v1/mcp",
		workOsClientId: "client_01K3A5415VF6QBQBG3XYCW91G6",
	},
	local: {
		environment: "local",
		appBaseUrl: "http://localhost:3000",
		apiBaseUrl: "http://localhost:7777",
		mcpBaseUrl: "http://localhost:7777/v1/mcp",
		workOsClientId: "client_01K6XQAY7JK6T5HXVSZW2S5VYK",
	},
};

export const DEFAULT_AUROCODE_ENVIRONMENT: AurocodeEnvironment = "production";

export interface ResolveAurocodeEnvironmentOptions {
	env?: Partial<NodeJS.ProcessEnv>;
}

function normalizeAurocodeEnvironment(
	value: string | undefined,
): AurocodeEnvironment | undefined {
	const normalized = value?.trim().toLowerCase();
	if (
		normalized === "production" ||
		normalized === "staging" ||
		normalized === "local"
	) {
		return normalized;
	}
	return undefined;
}

function readProcessEnv(): NodeJS.ProcessEnv {
	// `process` may be absent in browser-style runtimes (this module ships
	// from the browser entry of `@aurocode/shared`). Treat its absence as "no
	// env vars set" so callers always get a deterministic default.
	if (typeof process === "undefined" || !process?.env) {
		return {};
	}
	return process.env;
}

export function resolveAurocodeEnvironment(): AurocodeEnvironment {
	const env = readProcessEnv();
	return (
		normalizeAurocodeEnvironment(env[AUROCODE_ENVIRONMENT_OVERRIDE_ENV]) ??
		normalizeAurocodeEnvironment(env[AUROCODE_ENVIRONMENT_ENV]) ??
		DEFAULT_AUROCODE_ENVIRONMENT
	);
}

function getEnvConfig(env?: AurocodeEnvironment) {
	if (typeof env === "string") {
		return AUROCODE_ENVIRONMENTS[env];
	}
	return AUROCODE_ENVIRONMENTS[resolveAurocodeEnvironment()];
}

function applyConfigOverrides(
	config: AurocodeEnvironmentConfig,
	env: NodeJS.ProcessEnv,
): AurocodeEnvironmentConfig {
	if (env.AUROCODE_API_BASE_URL) {
		config = {
			...config,
			apiBaseUrl: env.AUROCODE_API_BASE_URL,
			mcpBaseUrl: `${env.AUROCODE_API_BASE_URL}/v1/mcp`,
		};
	}

	return config;
}

export function getAurocodeEnvironmentConfig(
	env?: AurocodeEnvironment,
): AurocodeEnvironmentConfig {
	const config = getEnvConfig(env);

	return applyConfigOverrides(config, readProcessEnv());
}

/**
 * Resolves a web app path, such as a server-provided
 * `AurocodeAccountUser.dataPrivacyPath`, against the Aurocode web app. Returns
 * undefined when either input is missing or the result would leave the app's
 * origin, so a bad path never becomes a link to somewhere else.
 */
export function resolveAurocodeAppUrl(
	path: string | undefined,
	appBaseUrl: string | undefined,
): string | undefined {
	if (!path || !appBaseUrl) {
		return undefined;
	}
	try {
		const url = new URL(path, appBaseUrl);
		return url.origin === new URL(appBaseUrl).origin ? url.href : undefined;
	} catch {
		return undefined;
	}
}
