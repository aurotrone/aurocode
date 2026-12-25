import { describe, expect, it } from "vitest";
import { aurocodeProviderCapabilities } from "../../utils/aurocode-provider-stage";
import { isCloudSessionsEnabled } from "./cloud-sessions";

describe("isCloudSessionsEnabled", () => {
	const optedIn = { AUROCODE_CLOUD_SESSIONS: "1" };

	it("follows the opt-in without a Aurocode provider stage", () => {
		expect(
			isCloudSessionsEnabled(optedIn, aurocodeProviderCapabilities(undefined)),
		).toBe(true);
		expect(
			isCloudSessionsEnabled({}, aurocodeProviderCapabilities(undefined)),
		).toBe(false);
	});

	it.each([
		"paused",
		"warning",
		"removed",
	] as const)("stops new cloud sessions in the %s stage", (stage) => {
		expect(
			isCloudSessionsEnabled(optedIn, aurocodeProviderCapabilities({ stage })),
		).toBe(false);
	});
});
