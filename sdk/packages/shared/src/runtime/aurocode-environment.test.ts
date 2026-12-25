import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	AUROCODE_ENVIRONMENT_ENV,
	AUROCODE_ENVIRONMENT_OVERRIDE_ENV,
	AUROCODE_ENVIRONMENTS,
	DEFAULT_AUROCODE_ENVIRONMENT,
	getAurocodeEnvironmentConfig,
	resolveAurocodeAppUrl,
	resolveAurocodeEnvironment,
} from "./aurocode-environment";

const ENV_KEYS = [
	AUROCODE_ENVIRONMENT_ENV,
	AUROCODE_ENVIRONMENT_OVERRIDE_ENV,
	"AUROCODE_API_BASE_URL",
] as const;

const originalEnvValues = Object.fromEntries(
	ENV_KEYS.map((key) => [key, process.env[key]]),
);

beforeEach(() => {
	vi.unstubAllGlobals();
	for (const key of ENV_KEYS) {
		delete process.env[key];
	}
});

afterEach(() => {
	vi.unstubAllGlobals();
	for (const key of ENV_KEYS) {
		const value = originalEnvValues[key];
		if (typeof value === "string") {
			process.env[key] = value;
		} else {
			delete process.env[key];
		}
	}
});

describe("resolveAurocodeEnvironment", () => {
	it("defaults to production when no env var is set", () => {
		expect(resolveAurocodeEnvironment()).toBe(DEFAULT_AUROCODE_ENVIRONMENT);
	});

	it("reads AUROCODE_ENVIRONMENT from process.env", () => {
		process.env[AUROCODE_ENVIRONMENT_ENV] = "staging";
		expect(resolveAurocodeEnvironment()).toBe("staging");

		process.env[AUROCODE_ENVIRONMENT_ENV] = "local";
		expect(resolveAurocodeEnvironment()).toBe("local");
	});

	it("prefers AUROCODE_ENVIRONMENT_OVERRIDE over AUROCODE_ENVIRONMENT", () => {
		process.env[AUROCODE_ENVIRONMENT_OVERRIDE_ENV] = "local";
		process.env[AUROCODE_ENVIRONMENT_ENV] = "staging";

		expect(resolveAurocodeEnvironment()).toBe("local");
	});

	it("normalizes case and surrounding whitespace", () => {
		process.env[AUROCODE_ENVIRONMENT_ENV] = "  STAGING  ";

		expect(resolveAurocodeEnvironment()).toBe("staging");
	});

	it("ignores unknown values and falls through to the next source", () => {
		process.env[AUROCODE_ENVIRONMENT_OVERRIDE_ENV] = "qa";
		process.env[AUROCODE_ENVIRONMENT_ENV] = "staging";
		expect(resolveAurocodeEnvironment()).toBe("staging");

		delete process.env[AUROCODE_ENVIRONMENT_OVERRIDE_ENV];
		process.env[AUROCODE_ENVIRONMENT_ENV] = "qa";
		expect(resolveAurocodeEnvironment()).toBe(DEFAULT_AUROCODE_ENVIRONMENT);
	});

	it("defaults to production when process is unavailable", () => {
		vi.stubGlobal("process", undefined);

		expect(resolveAurocodeEnvironment()).toBe(DEFAULT_AUROCODE_ENVIRONMENT);
	});
});

describe("getAurocodeEnvironmentConfig", () => {
	it("returns the config for an explicit environment", () => {
		expect(getAurocodeEnvironmentConfig("staging")).toBe(
			AUROCODE_ENVIRONMENTS.staging,
		);
		expect(getAurocodeEnvironmentConfig("local")).toBe(AUROCODE_ENVIRONMENTS.local);
		expect(getAurocodeEnvironmentConfig("production")).toBe(
			AUROCODE_ENVIRONMENTS.production,
		);
	});

	it("falls back to production by default", () => {
		expect(getAurocodeEnvironmentConfig()).toBe(AUROCODE_ENVIRONMENTS.production);
	});

	it("uses the resolved process.env environment when no explicit environment is provided", () => {
		process.env[AUROCODE_ENVIRONMENT_ENV] = "staging";

		expect(getAurocodeEnvironmentConfig()).toBe(AUROCODE_ENVIRONMENTS.staging);
	});

	it("applies AUROCODE_API_BASE_URL without mutating the catalog config", () => {
		process.env.AUROCODE_API_BASE_URL = "http://127.0.0.1:3000";

		expect(getAurocodeEnvironmentConfig("local")).toEqual({
			...AUROCODE_ENVIRONMENTS.local,
			apiBaseUrl: "http://127.0.0.1:3000",
			mcpBaseUrl: "http://127.0.0.1:3000/v1/mcp",
		});
		expect(AUROCODE_ENVIRONMENTS.local.apiBaseUrl).toBe("http://localhost:7777");
	});

	it("defaults to production when process is unavailable", () => {
		vi.stubGlobal("process", undefined);

		expect(getAurocodeEnvironmentConfig()).toBe(AUROCODE_ENVIRONMENTS.production);
	});
});

describe("resolveAurocodeAppUrl", () => {
	const app = "https://app.aurocode.bot";

	it("resolves a path and its query string on the app", () => {
		expect(resolveAurocodeAppUrl("/dashboard/account?tab=privacy", app)).toBe(
			"https://app.aurocode.bot/dashboard/account?tab=privacy",
		);
	});

	it("returns undefined for a missing path or app URL", () => {
		expect(resolveAurocodeAppUrl(undefined, app)).toBeUndefined();
		expect(resolveAurocodeAppUrl("", app)).toBeUndefined();
		expect(resolveAurocodeAppUrl("/dashboard", undefined)).toBeUndefined();
		expect(resolveAurocodeAppUrl("/dashboard", "not a url")).toBeUndefined();
	});

	it.each([
		"https://evil.example/dashboard",
		"//evil.example/dashboard",
		"javascript:alert(1)",
		"http://app.aurocode.bot/dashboard",
	])("rejects %s, which leaves the app's origin", (path) => {
		expect(resolveAurocodeAppUrl(path, app)).toBeUndefined();
	});
});

describe("AUROCODE_ENVIRONMENTS catalog", () => {
	it("exposes an environment field that matches its key", () => {
		for (const [key, config] of Object.entries(AUROCODE_ENVIRONMENTS)) {
			expect(config.environment).toBe(key);
		}
	});

	it("populates appBaseUrl, apiBaseUrl, and mcpBaseUrl for every environment", () => {
		for (const config of Object.values(AUROCODE_ENVIRONMENTS)) {
			expect(config.appBaseUrl).toMatch(/^https?:\/\//);
			expect(config.apiBaseUrl).toMatch(/^https?:\/\//);
			expect(config.mcpBaseUrl).toMatch(/^https?:\/\//);
		}
	});
});
