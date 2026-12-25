import { isAurocodeAccountNotAuthenticatedResult } from "@/lib/aurocode-account-state";
import type {
	AurocodeGitHubRepository,
	AurocodeIntegration,
} from "@/lib/aurocode-integrations-types";
import { desktopClient, openExternalUrl } from "@/lib/desktop-client";

export * from "@/lib/aurocode-integrations-types";

export type AurocodeIntegrationsListResult =
	| { status: "ok"; integrations: AurocodeIntegration[] }
	| { status: "not-authenticated" };

export async function listAurocodeIntegrations(): Promise<AurocodeIntegrationsListResult> {
	const result = await desktopClient.invoke("aurocode_integrations", {
		operation: "list",
	});
	if (isAurocodeAccountNotAuthenticatedResult(result)) {
		return { status: "not-authenticated" };
	}
	return {
		status: "ok",
		integrations: Array.isArray(result) ? (result as AurocodeIntegration[]) : [],
	};
}

export async function listAurocodeGitHubRepositories(): Promise<
	AurocodeGitHubRepository[]
> {
	const result = await desktopClient.invoke("aurocode_integrations", {
		operation: "listGitHubRepositories",
	});
	return Array.isArray(result) ? (result as AurocodeGitHubRepository[]) : [];
}

export async function fetchGitHubInstallUrl(): Promise<string> {
	const result = await desktopClient.invoke("aurocode_integrations", {
		operation: "githubInstallUrl",
	});
	if (isAurocodeAccountNotAuthenticatedResult(result)) {
		throw new Error("sign in to your Aurocode account first");
	}
	const url = (result as { url?: unknown } | null)?.url;
	if (typeof url !== "string" || !url.trim()) {
		throw new Error("no GitHub install URL was returned");
	}
	return url;
}

export async function openPersonalGitHubInstallUrl(
	fallbackUrl: string,
): Promise<void> {
	let url = fallbackUrl;
	try {
		url = await fetchGitHubInstallUrl();
	} catch {}
	await openExternalUrl(url);
}
