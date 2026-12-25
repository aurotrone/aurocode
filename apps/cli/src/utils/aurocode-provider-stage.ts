import {
	type AurocodeProviderStage,
	aurocodeProviderCapabilities,
	aurocodeProviderStageNotice,
	aurocodeProviderStageTitle,
	isAurocodeProvider,
	resolveAurocodeProviderStage,
} from "@aurocode/shared";
import type { CliMigrationNotice } from "../kanban-migration/notice";
import {
	AUROCODE_PROVIDER_STAGE_FLAG,
	getCliFeatureFlagsService,
} from "./feature-flags";

export {
	type AurocodeProviderStage,
	aurocodeProviderCapabilities,
	resolveAurocodeProviderStage,
} from "@aurocode/shared";

export function getAurocodeProviderStage(
	service = getCliFeatureFlagsService(),
): AurocodeProviderStage | undefined {
	// Read the variant separately: a JSON payload must never enable a false flag.
	const flags = service.getCacheSnapshot().flagsPayload;
	return resolveAurocodeProviderStage(
		flags?.featureFlags?.[AUROCODE_PROVIDER_STAGE_FLAG],
		flags?.featureFlagPayloads?.[AUROCODE_PROVIDER_STAGE_FLAG],
	);
}

/** Capabilities for the cached CLI stage; see aurocodeProviderCapabilities. */
export function getAurocodeProviderCapabilities(stage = getAurocodeProviderStage()) {
	return aurocodeProviderCapabilities(stage);
}

/** The CLI's one way to say where to switch providers. */
export const CHOOSE_ANOTHER_PROVIDER =
	"Choose another provider with /settings or `aurocode auth`";

/** The end of every removed-provider message; the TUI matches on it. */
export const AUROCODE_PROVIDER_REMOVED_GUIDANCE = `${CHOOSE_ANOTHER_PROVIDER} to continue. Your tasks and settings are not affected.`;

/** Led by the PostHog title when one is set, so it names the notice's date. */
export function aurocodeProviderRemovedMessage(
	stage = getAurocodeProviderStage(),
): string {
	return `${aurocodeProviderStageTitle("removed", stage)}. ${AUROCODE_PROVIDER_REMOVED_GUIDANCE}`;
}

export class AurocodeProviderRemovedError extends Error {
	constructor(stage = getAurocodeProviderStage()) {
		super(aurocodeProviderRemovedMessage(stage));
		this.name = "AurocodeProviderRemovedError";
	}
}

/** True once the provider stage reaches "removed" and the provider is Aurocode-managed. */
export function isAurocodeProviderRemoved(
	providerId: string | undefined,
	stage = getAurocodeProviderStage(),
): boolean {
	return (
		!aurocodeProviderCapabilities(stage).canUseAurocodeProvider &&
		isAurocodeProvider(providerId ?? "")
	);
}

export function assertAurocodeProviderAvailable(
	providerId: string | undefined,
): void {
	if (isAurocodeProviderRemoved(providerId)) {
		throw new AurocodeProviderRemovedError();
	}
}

/** The notice for a Aurocode-managed provider in the warning or removed stage. */
export function getAurocodeProviderStageNotice(
	providerId: string,
	stage = getAurocodeProviderStage(),
): CliMigrationNotice | undefined {
	if (!isAurocodeProvider(providerId)) return undefined;
	const notice = aurocodeProviderStageNotice(stage, "tasks");
	if (!notice) return undefined;
	return {
		// One id per stage, so closing the warning does not hide the removal.
		id: `aurocode-cli-aurocode-provider-${notice.stage}`,
		title: notice.title,
		body: notice.message,
		url: notice.announcementUrl,
		openLabel: "Read the announcement",
		refundsUrl: notice.refundsUrl,
		anyView: true,
		providerStage: notice.stage,
	};
}
