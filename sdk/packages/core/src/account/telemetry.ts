import type { ProviderSettingsManager } from "../services/storage/provider-settings-manager";
import type { AurocodeAccountUser } from "./types";

/** Account identity shared by telemetry and feature-flag integrations. */
export interface AurocodeAccountTelemetryIdentity {
	id: string;
	email?: string;
	provider: "aurocode";
	organizationId?: string;
	organizationName?: string;
	memberId?: string;
}

/**
 * Resolve the authenticated user and active organization once so every client
 * applies the same cross-surface account dimensions.
 */
export function resolveAurocodeAccountTelemetryIdentity(
	user: AurocodeAccountUser,
): AurocodeAccountTelemetryIdentity {
	const activeOrganization = user.organizations?.find(
		(organization) => organization.active,
	);
	return {
		id: user.id,
		email: user.email,
		provider: "aurocode",
		organizationId: activeOrganization?.organizationId,
		organizationName: activeOrganization?.name,
		memberId: activeOrganization?.memberId,
	};
}

/**
 * Persist the latest active organization alongside OAuth settings. Detached
 * runtime processes (notably the shared Hub) can then enrich task telemetry
 * without making their own account API request.
 */
export function persistAurocodeAccountTelemetryIdentity(
	manager: Pick<
		ProviderSettingsManager,
		"getProviderSettings" | "saveProviderSettings"
	>,
	identity: AurocodeAccountTelemetryIdentity,
): boolean {
	try {
		const persisted = manager.getProviderSettings("aurocode");
		if (!persisted) return false;
		manager.saveProviderSettings(
			{
				...persisted,
				auth: {
					...persisted.auth,
					accountId: identity.id,
					organizationId: identity.organizationId,
					organizationName: identity.organizationName,
					memberId: identity.memberId,
				},
			},
			{ setLastUsed: false },
		);
		return true;
	} catch {
		// Account display and telemetry must continue if settings are read-only.
		return false;
	}
}
