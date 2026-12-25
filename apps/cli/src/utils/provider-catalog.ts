import {
	listLocalProviders as internalListLocalProviders,
	type ProviderSettingsManager,
} from "@aurocode/core";
import { isAurocodeProviderRemoved } from "./aurocode-provider-stage";

export async function listLocalProviders(
	manager: ProviderSettingsManager,
): ReturnType<typeof internalListLocalProviders> {
	const catalog = await internalListLocalProviders(manager, {
		isAurocodePassEnabled: true,
	});
	return {
		...catalog,
		providers: catalog.providers.filter((p) => !isAurocodeProviderRemoved(p.id)),
	};
}
