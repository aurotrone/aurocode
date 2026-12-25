import {
	type AurocodeAccountBalance,
	type AurocodeAccountOrganization,
	type AurocodeAccountOrganizationBalance,
	AurocodeAccountService,
	type AurocodeAccountUser,
	type AurocodeSubscriptionPlan,
	formatProviderOAuthApiKey,
	getPersistedProviderApiKey,
	getProviderOAuthCredentialsFromSettings,
	getValidAurocodeCredentials,
	type ProviderSettings,
	ProviderSettingsManager,
	persistAurocodeAccountTelemetryIdentity,
	resolveAurocodeAccountTelemetryIdentity,
	saveLocalProviderOAuthCredentials,
	type UserCurrentPlan,
} from "@aurocode/core";
import { getAurocodeEnvironmentConfig, resolveAurocodeAppUrl } from "@aurocode/shared";
import { formatCreditBalance, normalizeCreditBalance } from "../utils/output";
import { identifyTelemetryAccount } from "../utils/telemetry";
import type { Config } from "../utils/types";

export const AUROCODE_CREDITS_DASHBOARD_URL =
	"https://app.aurocode.bot/dashboard/account?tab=credits";

type AurocodeAccountConfig = Pick<Config, "apiKey" | "logger" | "providerId">;

const AUROCODE_PASS_PROVIDER_ID = "aurocode-pass";

export interface AurocodeAccountSnapshot {
	user: AurocodeAccountUser;
	balance: AurocodeAccountBalance;
	organizationBalance: AurocodeAccountOrganizationBalance | null;
	organizations: AurocodeAccountOrganization[];
	activeOrganization: AurocodeAccountOrganization | null;
	displayedBalance: number;
	privacySettingsUrl?: string;
}

export function formatAurocodeCredits(value: number): string {
	return formatCreditBalance(normalizeCreditBalance(value));
}

// FIXME: These message checks are temporary until structured error types are
// passed through to the CLI instead of plain error strings.
export function isAurocodeAccountAuthErrorMessage(message: string): boolean {
	const normalized = message.trim().toLowerCase();
	return (
		normalized === "no aurocode account auth token found" ||
		normalized.includes("requires re-authentication")
	);
}

export function isAurocodeAccountCreditsErrorMessage(message: string): boolean {
	const normalized = message.trim().toLowerCase();
	// The Aurocode API's 402 response carries `code: "insufficient_credits"` and
	// the message "Not enough credits available". Depending on how much of the
	// payload survives error extraction, the CLI may see the raw JSON blob or
	// just the human-readable message, so match both. The
	// "insufficient balance" pair is an older backend phrasing kept for safety.
	return (
		normalized.includes("insufficient_credits") ||
		normalized.includes("not enough credits") ||
		(normalized.includes("insufficient balance") &&
			normalized.includes("aurocode credits balance"))
	);
}

function resolveAccountApiBaseUrl(input: {
	aurocodeApiBaseUrl?: string;
	aurocodeProviderSettings?: ProviderSettings;
}): string {
	const settingsBaseUrl = input.aurocodeProviderSettings?.baseUrl?.trim();
	if (settingsBaseUrl) {
		return settingsBaseUrl;
	}
	const configuredBaseUrl = input.aurocodeApiBaseUrl?.trim();
	if (configuredBaseUrl) {
		return configuredBaseUrl;
	}
	return getAurocodeEnvironmentConfig().apiBaseUrl;
}

function resolveAurocodeAccountAuthToken(input: {
	config: AurocodeAccountConfig;
	aurocodeProviderSettings?: ProviderSettings;
}): string | undefined {
	const configApiKey =
		input.config.providerId === "aurocode" ? input.config.apiKey.trim() : "";
	return (
		getPersistedProviderApiKey("aurocode", input.aurocodeProviderSettings) ||
		configApiKey ||
		undefined
	);
}

async function resolveValidAurocodeAccountAuthToken(input: {
	config: AurocodeAccountConfig;
	aurocodeProviderSettings?: ProviderSettings;
	manager: ProviderSettingsManager;
	apiBaseUrl: string;
}): Promise<string | undefined> {
	const settings = input.aurocodeProviderSettings;
	const credentials = settings
		? getProviderOAuthCredentialsFromSettings("aurocode", settings)
		: null;
	if (settings && credentials) {
		const nextCredentials = await getValidAurocodeCredentials(credentials, {
			apiBaseUrl: input.apiBaseUrl,
		});
		if (!nextCredentials) {
			throw new Error(
				"Aurocode account requires re-authentication. Run aurocode auth aurocode.",
			);
		}
		const nextAccessToken = formatProviderOAuthApiKey("aurocode", nextCredentials);
		if (nextCredentials !== credentials) {
			saveLocalProviderOAuthCredentials(
				input.manager,
				"aurocode",
				settings,
				nextCredentials,
				{ setLastUsed: false },
			);
		}
		return nextAccessToken;
	}
	return resolveAurocodeAccountAuthToken({
		config: input.config,
		aurocodeProviderSettings: settings,
	});
}

export async function createAurocodeAccountService(input: {
	config: AurocodeAccountConfig;
	aurocodeApiBaseUrl?: string;
	aurocodeProviderSettings?: ProviderSettings;
	providerSettingsManager?: ProviderSettingsManager;
}): Promise<AurocodeAccountService | undefined> {
	const manager =
		input.providerSettingsManager ?? new ProviderSettingsManager();
	const settings =
		manager.getProviderSettings("aurocode") ?? input.aurocodeProviderSettings;
	const apiBaseUrl = resolveAccountApiBaseUrl({
		aurocodeApiBaseUrl: input.aurocodeApiBaseUrl,
		aurocodeProviderSettings: settings,
	});
	const authToken = await resolveValidAurocodeAccountAuthToken({
		config: input.config,
		aurocodeProviderSettings: settings,
		manager,
		apiBaseUrl,
	});
	if (!authToken) {
		return undefined;
	}
	return new AurocodeAccountService({
		apiBaseUrl,
		getAuthToken: async () => authToken,
	});
}

export async function loadAurocodeAccountSnapshot(input: {
	config: AurocodeAccountConfig;
	aurocodeApiBaseUrl?: string;
	aurocodeProviderSettings?: ProviderSettings;
}): Promise<AurocodeAccountSnapshot> {
	const service = await createAurocodeAccountService(input);
	if (!service) {
		throw new Error("No Aurocode account auth token found");
	}

	const user = await service.fetchMe();
	const organizations = user.organizations ?? [];
	const activeOrganization =
		organizations.find((organization) => organization.active) ?? null;
	const [balance, organizationBalance] = await Promise.all([
		service.fetchBalance(user.id),
		activeOrganization
			? service.fetchOrganizationBalance(activeOrganization.organizationId)
			: Promise.resolve(null),
	]);
	const displayedBalance = activeOrganization
		? (organizationBalance?.balance ?? balance.balance)
		: balance.balance;
	const accountContext = resolveAurocodeAccountTelemetryIdentity(user);
	identifyTelemetryAccount(accountContext, input.config.logger);
	persistAurocodeAccountTelemetryIdentity(
		new ProviderSettingsManager(),
		accountContext,
	);

	return {
		user,
		balance,
		organizationBalance,
		organizations,
		activeOrganization,
		displayedBalance,
		privacySettingsUrl: resolveAurocodeAppUrl(
			user.dataPrivacyPath,
			getAurocodeEnvironmentConfig().appBaseUrl,
		),
	};
}

export async function switchAurocodeAccount(input: {
	config: AurocodeAccountConfig;
	organizationId?: string | null;
	aurocodeApiBaseUrl?: string;
	aurocodeProviderSettings?: ProviderSettings;
}): Promise<void> {
	const service = await createAurocodeAccountService(input);
	if (!service) {
		throw new Error("No Aurocode account auth token found");
	}
	await service.switchAccount(input.organizationId);
}

export async function loadIndividualSubscriptionPlans(input: {
	config: AurocodeAccountConfig;
	aurocodeApiBaseUrl?: string;
	aurocodeProviderSettings?: ProviderSettings;
}): Promise<AurocodeSubscriptionPlan[]> {
	const service = await createAurocodeAccountService(input);
	if (!service) {
		throw new Error("No Aurocode account auth token found");
	}
	return service.fetchAvailableSubscriptionPlans({ type: "individual" });
}

export async function loadCurrentUserPlan(input: {
	config: AurocodeAccountConfig;
	aurocodeApiBaseUrl?: string;
	aurocodeProviderSettings?: ProviderSettings;
}): Promise<UserCurrentPlan | undefined> {
	const service = await createAurocodeAccountService(input);
	if (!service) {
		throw new Error("No Aurocode account auth token found");
	}
	return service.fetchCurrentUserPlan();
}

export async function loadCurrentUserPlanFromProviderSettings(input: {
	providerSettingsManager: ProviderSettingsManager;
	aurocodeApiBaseUrl?: string;
}): Promise<UserCurrentPlan | undefined> {
	const service = await createAurocodeAccountService({
		config: { apiKey: "", logger: undefined, providerId: "aurocode" },
		aurocodeApiBaseUrl: input.aurocodeApiBaseUrl,
		providerSettingsManager: input.providerSettingsManager,
	});
	if (!service) {
		throw new Error("No Aurocode account auth token found");
	}
	return service.fetchCurrentUserPlan();
}

export async function loadIndividualSubscriptionPlansFromProviderSettings(input: {
	providerSettingsManager: ProviderSettingsManager;
	aurocodeApiBaseUrl?: string;
}): Promise<AurocodeSubscriptionPlan[]> {
	const service = await createAurocodeAccountService({
		config: { apiKey: "", logger: undefined, providerId: "aurocode" },
		aurocodeApiBaseUrl: input.aurocodeApiBaseUrl,
		providerSettingsManager: input.providerSettingsManager,
	});
	if (!service) {
		throw new Error("No Aurocode account auth token found");
	}
	return service.fetchAvailableSubscriptionPlans({ type: "individual" });
}

async function onChangeToAurocodePass(config: AurocodeAccountConfig) {
	try {
		await switchAurocodeAccount({
			config: config,
			organizationId: null,
		});
	} catch (error) {
		config.logger?.debug("Failed to switch AurocodePass to personal account", {
			error,
		});
	}
}

export async function onProviderChange(input: {
	config: AurocodeAccountConfig;
	providerId: string;
}): Promise<void> {
	if (input.providerId === AUROCODE_PASS_PROVIDER_ID) {
		return onChangeToAurocodePass(input.config);
	}

	return;
}
