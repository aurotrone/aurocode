import { AUROCODE_BUILD_ENV_ENV } from "@aurocode/shared";
import { describe, expect, it } from "vitest";
import {
	DEFAULT_HUB_PORT,
	resolveDefaultHubPort,
	resolveHubEndpointOptions,
} from "./defaults";

const DEV_HUB_PORT = 25466;

describe("resolveDefaultHubPort", () => {
	it("returns the dev hub port when AUROCODE_BUILD_ENV is development and AUROCODE_HUB_PORT is unset", () => {
		expect(
			resolveDefaultHubPort({
				env: { [AUROCODE_BUILD_ENV_ENV]: "development" },
				execArgv: [],
			}),
		).toBe(DEV_HUB_PORT);
	});

	it("returns the production hub port when AUROCODE_BUILD_ENV is production and AUROCODE_HUB_PORT is unset", () => {
		expect(
			resolveDefaultHubPort({
				env: { [AUROCODE_BUILD_ENV_ENV]: "production" },
				execArgv: [],
			}),
		).toBe(DEFAULT_HUB_PORT);
	});

	it("returns the production hub port when the build env cannot be determined", () => {
		expect(resolveDefaultHubPort({ env: {}, execArgv: [] })).toBe(
			DEFAULT_HUB_PORT,
		);
	});

	it("treats --conditions=development as a development build", () => {
		expect(
			resolveDefaultHubPort({
				env: {},
				execArgv: ["--conditions=development"],
			}),
		).toBe(DEV_HUB_PORT);
	});

	it("honors an explicit AUROCODE_HUB_PORT override in development", () => {
		expect(
			resolveDefaultHubPort({
				env: {
					[AUROCODE_BUILD_ENV_ENV]: "development",
					AUROCODE_HUB_PORT: "31000",
				},
				execArgv: [],
			}),
		).toBe(31000);
	});

	it("honors an explicit AUROCODE_HUB_PORT override in production", () => {
		expect(
			resolveDefaultHubPort({
				env: {
					[AUROCODE_BUILD_ENV_ENV]: "production",
					AUROCODE_HUB_PORT: "31000",
				},
				execArgv: [],
			}),
		).toBe(31000);
	});

	it("falls back to the dev default when AUROCODE_HUB_PORT is invalid in development", () => {
		expect(
			resolveDefaultHubPort({
				env: {
					[AUROCODE_BUILD_ENV_ENV]: "development",
					AUROCODE_HUB_PORT: "not-a-port",
				},
				execArgv: [],
			}),
		).toBe(DEV_HUB_PORT);
	});

	it("falls back to the production default when AUROCODE_HUB_PORT is invalid in production", () => {
		expect(
			resolveDefaultHubPort({
				env: {
					[AUROCODE_BUILD_ENV_ENV]: "production",
					AUROCODE_HUB_PORT: "0",
				},
				execArgv: [],
			}),
		).toBe(DEFAULT_HUB_PORT);
	});
});

describe("resolveHubEndpointOptions", () => {
	it("composes the dev hub port when overrides are not provided in development", () => {
		expect(
			resolveHubEndpointOptions(
				{},
				{
					env: { [AUROCODE_BUILD_ENV_ENV]: "development" },
					execArgv: [],
				},
			),
		).toEqual({
			host: "127.0.0.1",
			port: DEV_HUB_PORT,
			pathname: "/hub",
		});
	});

	it("respects explicit port overrides regardless of build env", () => {
		expect(
			resolveHubEndpointOptions(
				{ port: 40000 },
				{
					env: { [AUROCODE_BUILD_ENV_ENV]: "development" },
					execArgv: [],
				},
			).port,
		).toBe(40000);
	});
});
