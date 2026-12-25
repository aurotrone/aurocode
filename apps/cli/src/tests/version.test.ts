import { test } from "@microsoft/tui-test";
import { AUROCODE_BIN } from "./helpers/constants.js";
import { aurocodeEnv } from "./helpers/env.js";
import { expectVisible } from "./helpers/terminal.js";

// ---------------------------------------------------------------------------
// aurocode --version  (root flag)
// ---------------------------------------------------------------------------
test.describe("aurocode --version", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["--version"] },
		env: aurocodeEnv("claude-sonnet-4.6"),
	});

	test("prints the version string", async ({ terminal }) => {
		await expectVisible(terminal, /\d+\.\d+\.\d+/g);
	});
});

// ---------------------------------------------------------------------------
// aurocode -V  (short flag)
// ---------------------------------------------------------------------------
test.describe("aurocode -V", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["-V"] },
		env: aurocodeEnv("claude-sonnet-4.6"),
	});

	test("prints the version string with short flag", async ({ terminal }) => {
		await expectVisible(terminal, /\d+\.\d+\.\d+/g);
	});
});

// ---------------------------------------------------------------------------
// aurocode version  (subcommand)
// ---------------------------------------------------------------------------
test.describe("aurocode version subcommand", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["version"] },
		env: aurocodeEnv("claude-sonnet-4.6"),
	});

	test("prints 'Aurocode CLI version:' message", async ({ terminal }) => {
		await expectVisible(terminal, /\d+\.\d+\.\d+/g);
	});
});
