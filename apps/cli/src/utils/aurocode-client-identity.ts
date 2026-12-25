import { setAurocodeClientIdentity } from "@aurocode/shared";
import { getCliBuildInfo } from "./common";

export function registerAurocodeClientIdentity(name: string): void {
	const { version } = getCliBuildInfo();
	setAurocodeClientIdentity({
		name,
		version,
		platform: "cli",
		platformVersion: version,
	});
}
