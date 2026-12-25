import { HostProvider } from "@/hosts/host-provider"
import { ExtensionRegistryInfo } from "@/registry"
import { EmptyRequest } from "@/shared/proto/aurocode/common"
import { Logger } from "@/shared/services/Logger"

// Canonical header names for extra client/host context
const AurocodeHeaders = {
	PLATFORM: "X-PLATFORM",
	PLATFORM_VERSION: "X-PLATFORM-VERSION",
	CLIENT_VERSION: "X-CLIENT-VERSION",
	CLIENT_TYPE: "X-CLIENT-TYPE",
	CORE_VERSION: "X-CORE-VERSION",
	IS_MULTIROOT: "X-IS-MULTIROOT",
} as const

export function buildExternalBasicHeaders(): Record<string, string> {
	return {
		"User-Agent": `Aurocode/${ExtensionRegistryInfo.version}`,
	}
}

export async function buildBasicAurocodeHeaders(): Promise<Record<string, string>> {
	const headers: Record<string, string> = buildExternalBasicHeaders()
	try {
		const host = await HostProvider.env.getHostVersion(EmptyRequest.create({}))
		headers[AurocodeHeaders.PLATFORM] = host.platform || "unknown"
		headers[AurocodeHeaders.PLATFORM_VERSION] = host.version || "unknown"
		headers[AurocodeHeaders.CLIENT_TYPE] = host.aurocodeType || "unknown"
		headers[AurocodeHeaders.CLIENT_VERSION] = host.aurocodeVersion || "unknown"
	} catch (error) {
		Logger.log("Failed to get IDE/platform info via HostBridge EnvService.getHostVersion", error)
		headers[AurocodeHeaders.PLATFORM] = "unknown"
		headers[AurocodeHeaders.PLATFORM_VERSION] = "unknown"
		headers[AurocodeHeaders.CLIENT_TYPE] = "unknown"
		headers[AurocodeHeaders.CLIENT_VERSION] = "unknown"
	}
	headers[AurocodeHeaders.CORE_VERSION] = ExtensionRegistryInfo.version

	return headers
}
