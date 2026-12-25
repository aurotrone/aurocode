// ---------------------------------------------------------------------------
// Environment helpers for test setup.
//
// Usage:
//   test.use({ env: aurocodeEnv("default") });
//   test.use({ env: aurocodeEnv("claude-sonnet-4.6") });
//   test.use({ env: aurocodeEnv("/absolute/path/to/config") });
// ---------------------------------------------------------------------------

import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

export const TEST_SUITE_ROOT = new URL("../", import.meta.url).pathname;

let envCounter = 0;

/**
 * Trusts the folders the suites launch the CLI in (this checkout and `/tmp`)
 * so the workspace trust prompt stays out of tests that run in a terminal.
 */
export function trustTestWorkspaces(dataDir: string): void {
	const checkoutRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], {
		encoding: "utf8",
	}).trim();
	const settingsDir = path.join(dataDir, "settings");
	mkdirSync(settingsDir, { recursive: true });
	writeFileSync(
		path.join(settingsDir, "trusted-workspaces.json"),
		JSON.stringify({ trustedWorkspaces: [checkoutRoot, "/tmp"] }),
	);
}

function createIsolatedAurocodeDir(sourceDir: string): string {
	const tempRoot = mkdtempSync(path.join(os.tmpdir(), "aurocode-tui-test-"));
	const targetDir = path.join(tempRoot, "aurocode");
	cpSync(sourceDir, targetDir, {
		recursive: true,
		errorOnExist: false,
		force: true,
	});
	mkdirSync(path.join(targetDir, "home"), { recursive: true });
	return targetDir;
}

function nextHubPort(): string {
	envCounter += 1;
	const basePort = 30_000 + (process.pid % 10_000);
	return String(basePort + (envCounter % 10_000));
}

/**
 * Build the process environment for a aurocode test.
 *
 * @param configDir - Named config under `configs/`, or an absolute path.
 * @param extra     - Additional env vars to merge in (override defaults).
 */
export function aurocodeEnv(
	configDir: string,
	extra: NodeJS.ProcessEnv = {},
): NodeJS.ProcessEnv {
	const aurocodePath = path.isAbsolute(configDir)
		? configDir
		: path.join(TEST_SUITE_ROOT, "configs", configDir);
	const isolatedAurocodePath = createIsolatedAurocodeDir(aurocodePath);
	const dataDir = path.join(isolatedAurocodePath, "data");
	trustTestWorkspaces(dataDir);

	// Determine effective VCR mode: extra overrides > parent env > default "playback"
	const effectiveVcrMode =
		extra.AUROCODE_VCR ?? process.env.AUROCODE_VCR ?? "playback";

	// During recording, authenticated configs read real OAuth credentials from
	// ~/.aurocode/data/settings/providers.json while keeping all other settings
	// (model, provider, global state) from the mock config directory.
	const isRecording = effectiveVcrMode === "record";
	const isAuthenticated = configDir !== "unauthenticated";
	const realProvidersFile =
		isRecording && isAuthenticated
			? path.join(os.homedir(), ".aurocode", "data", "settings", "providers.json")
			: undefined;

	// Remove CI so terminal renderers treat the spawned process as interactive.
	// Remove VITEST so the spawned CLI binary doesn't skip initVcr().
	// cli/src/index.ts guards `initVcr` behind `process.env.VITEST !== "true"`,
	// so if the parent vitest process's VITEST=true leaks into the child, VCR
	// recording/playback is silently skipped.
	const { CI: _ci, VITEST: _vitest, ...cleanEnv } = process.env;
	if (!isAuthenticated) {
		delete cleanEnv.AUROCODE_API_KEY;
	}

	// Only enable VCR when a cassette path is provided (via extra or parent env),
	// otherwise tests without cassettes would trigger a spurious
	// "[VCR] No AUROCODE_VCR_CASSETTE" warning on every run.
	const hasCassette = !!(
		extra.AUROCODE_VCR_CASSETTE ?? process.env.AUROCODE_VCR_CASSETTE
	);
	const vcrDefaults = hasCassette
		? { AUROCODE_VCR: "playback", AUROCODE_VCR_FILTER: "" }
		: {};

	// the order of these env vars matter; later ones override earlier ones
	return {
		...vcrDefaults,
		...cleanEnv,
		...(realProvidersFile
			? { AUROCODE_PROVIDER_SETTINGS_PATH: realProvidersFile }
			: {}),
		AUROCODE_TELEMETRY_DISABLED: "1",
		HOME: path.join(isolatedAurocodePath, "home"),
		AUROCODE_DIR: isolatedAurocodePath,
		AUROCODE_DATA_DIR: dataDir,
		AUROCODE_DB_DATA_DIR: path.join(dataDir, "db"),
		AUROCODE_GLOBAL_SETTINGS_PATH: path.join(
			dataDir,
			"settings",
			"global-settings.json",
		),
		AUROCODE_HOOKS_LOG_PATH: path.join(dataDir, "logs", "hooks.jsonl"),
		AUROCODE_HUB_DISCOVERY_PATH: path.join(
			dataDir,
			"locks",
			"hub",
			"discovery.json",
		),
		AUROCODE_HUB_PORT: nextHubPort(),
		AUROCODE_MCP_SETTINGS_PATH: path.join(
			dataDir,
			"settings",
			"aurocode_mcp_settings.json",
		),
		...(realProvidersFile
			? {}
			: {
					AUROCODE_PROVIDER_SETTINGS_PATH: path.join(
						dataDir,
						"settings",
						"providers.json",
					),
				}),
		AUROCODE_SESSION_DATA_DIR: path.join(dataDir, "sessions"),
		AUROCODE_TEAM_DATA_DIR: path.join(dataDir, "teams"),
		AUROCODE_DISABLE_AUROCODE_PASS_NOTICE: "1",
		NO_UPDATE_NOTIFIER: "1",
		AUROCODE_NO_AUTO_UPDATE: "1",
		...extra,
	};
}
