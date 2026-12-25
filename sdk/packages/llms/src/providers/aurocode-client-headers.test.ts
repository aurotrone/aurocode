import { getAurocodeClientIdentity, setAurocodeClientIdentity } from "@aurocode/shared";
import { afterEach, describe, expect, it } from "vitest";
import { buildAurocodeClientHeaders } from "./aurocode-client-headers";

afterEach(() => {
	setAurocodeClientIdentity(undefined);
});

describe("buildAurocodeClientHeaders", () => {
	it("falls back to the SDK client type when no identity is registered", () => {
		expect(getAurocodeClientIdentity()).toBeUndefined();
		expect(buildAurocodeClientHeaders()).toEqual({
			"HTTP-Referer": "https://aurocode.bot",
			"X-Title": "Aurocode",
			"X-IS-MULTIROOT": "false",
			"User-Agent": "Aurocode/unknown",
			"X-CLIENT-TYPE": "aurocode-sdk",
			"X-CLIENT-VERSION": "unknown",
			"X-PLATFORM": "aurocode-sdk",
			"X-PLATFORM-VERSION": "unknown",
		});
	});

	it("stamps the registered client identity", () => {
		setAurocodeClientIdentity({
			name: "VSCode Extension",
			version: "3.40.0",
			platform: "Visual Studio Code",
			platformVersion: "1.100.0",
		});

		expect(buildAurocodeClientHeaders()).toMatchObject({
			"User-Agent": "Aurocode/3.40.0",
			"X-CLIENT-TYPE": "VSCode Extension",
			"X-CLIENT-VERSION": "3.40.0",
			"X-PLATFORM": "Visual Studio Code",
			"X-PLATFORM-VERSION": "1.100.0",
		});
	});

	it("ignores blank identity fields and honors an explicit override", () => {
		setAurocodeClientIdentity({ name: "  ", version: "9.9.9" });

		expect(buildAurocodeClientHeaders()).toMatchObject({
			"X-CLIENT-TYPE": "aurocode-sdk",
			"X-CLIENT-VERSION": "9.9.9",
			"X-PLATFORM": "aurocode-sdk",
			"X-PLATFORM-VERSION": "9.9.9",
		});
		expect(
			buildAurocodeClientHeaders({ name: "aurocode-cli", version: "1.2.3" }),
		).toMatchObject({
			"X-CLIENT-TYPE": "aurocode-cli",
			"X-CLIENT-VERSION": "1.2.3",
		});
	});
});
