import { test } from "@microsoft/tui-test";
import { AUROCODE_BIN } from "./helpers/constants.js";
import { aurocodeEnv } from "./helpers/env.js";
import { expectVisible } from "./helpers/terminal.js";

const HELP_TERMINAL = { columns: 120, rows: 50 };

// ===========================================================================
// aurocode --help  (root help)
// ===========================================================================
test.describe("aurocode --help", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["--help"] },
		env: aurocodeEnv("claude-sonnet-4.6"),
		...HELP_TERMINAL,
	});

	test("shows Usage line and lists all subcommands", async ({ terminal }) => {
		await expectVisible(terminal, [
			"Usage:",
			"history|h",
			"auth [options]",
			"version",
			"update [options]",
			"hub ",
		]);
	});

	test("shows all root-level option flags", async ({ terminal }) => {
		await expectVisible(terminal, [
			"--plan",
			"--timeout",
			"--model",
			"--verbose",
			"--cwd",
			"--config",
			"--thinking",
			"--retries",
			"--json",
			"--acp",
			"--update",
		]);
	});
});

// ===========================================================================
// aurocode -h  (short help flag)
// ===========================================================================
test.describe("aurocode -h", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["-h"] },
		env: aurocodeEnv("claude-sonnet-4.6"),
		...HELP_TERMINAL,
	});

	test("shows Usage line with short flag", async ({ terminal }) => {
		await expectVisible(terminal, "Usage:");
	});
});

// ===========================================================================
// aurocode history --help
// ===========================================================================
test.describe("aurocode history --help", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["history", "--help"] },
		env: aurocodeEnv("claude-sonnet-4.6"),
		...HELP_TERMINAL,
	});

	test("shows history usage and all flags", async ({ terminal }) => {
		await expectVisible(terminal, ["Usage:", "--limit", "--config"]);
	});
});

// ===========================================================================
// aurocode h --help  (history alias)
// ===========================================================================
test.describe("aurocode h --help (history alias)", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["h", "--help"] },
		env: aurocodeEnv("claude-sonnet-4.6"),
		...HELP_TERMINAL,
	});

	test("shows history usage and flags via alias", async ({ terminal }) => {
		await expectVisible(terminal, ["Usage:", "--limit"]);
	});
});

// ===========================================================================
// aurocode config --help
// ===========================================================================
test.describe("aurocode config --help", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["config", "--help"] },
		env: aurocodeEnv("claude-sonnet-4.6"),
		...HELP_TERMINAL,
	});

	test("shows config usage and --config flag", async ({ terminal }) => {
		await expectVisible(terminal, ["Usage:", "--config"]);
	});
});

// ===========================================================================
// aurocode auth --help
// ===========================================================================
test.describe("aurocode auth --help", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["auth", "--help"] },
		env: aurocodeEnv("claude-sonnet-4.6"),
		...HELP_TERMINAL,
	});

	test("shows auth usage and all flags", async ({ terminal }) => {
		await expectVisible(terminal, [
			"Usage:",
			"--provider",
			"--apikey",
			"--modelid",
			"--baseurl",
			"--config",
		]);
	});
});

// ===========================================================================
// aurocode version --help
// ===========================================================================
test.describe("aurocode version --help", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["version", "--help"] },
		env: aurocodeEnv("claude-sonnet-4.6"),
		...HELP_TERMINAL,
	});

	test("shows version command usage", async ({ terminal }) => {
		await expectVisible(terminal, "Usage:");
	});
});

// ===========================================================================
// aurocode update --help
// ===========================================================================
test.describe("aurocode update --help", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["update", "--help"] },
		env: aurocodeEnv("claude-sonnet-4.6"),
		...HELP_TERMINAL,
	});

	test("shows update usage and --verbose flag", async ({ terminal }) => {
		await expectVisible(terminal, ["Usage:", "--verbose"]);
	});
});

// ===========================================================================
// aurocode doctor --help
// ===========================================================================
test.describe("aurocode doctor --help", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["doctor", "--help"] },
		env: aurocodeEnv("claude-sonnet-4.6"),
		...HELP_TERMINAL,
	});

	test("shows doctor usage and lists fix and log subcommands", async ({
		terminal,
	}) => {
		await expectVisible(terminal, ["Usage:", "fix", "log"]);
	});
});
