import { setAurocodeClientIdentity } from "@aurocode/shared"
import { HostProvider } from "@/hosts/host-provider"
import { ExtensionRegistryInfo } from "@/registry"
import { AurocodeClient } from "@/shared/aurocode"
import { EmptyRequest } from "@/shared/proto/aurocode/common"
import { Logger } from "@/shared/services/Logger"

export async function registerAurocodeClientIdentity(): Promise<void> {
	try {
		const host = await HostProvider.env.getHostVersion(EmptyRequest.create({}))
		setAurocodeClientIdentity({
			name: host.aurocodeType || AurocodeClient.VSCode,
			version: host.aurocodeVersion || ExtensionRegistryInfo.version,
			platform: host.platform || undefined,
			platformVersion: host.version || undefined,
		})
	} catch (error) {
		Logger.log("Failed to get IDE/platform info via HostBridge EnvService.getHostVersion", error)
		setAurocodeClientIdentity({
			name: AurocodeClient.VSCode,
			version: ExtensionRegistryInfo.version,
		})
	}
}
