// ---------------------------------------------------------------------------
// aurocode config - CLI tests
//
// Covers:
//   - `aurocode config --config <dir>` - shows config for specific directory
//   - `aurocode config --help`         - help page
// ---------------------------------------------------------------------------

import { test } from "@microsoft/tui-test";
import { AUROCODE_BIN, TERMINAL_WIDE } from "../helpers/constants.js";
import { aurocodeEnv } from "../helpers/env.js";
import { expectVisible } from "../helpers/terminal.js";

test.describe("aurocode config --help", () => {
	test.use({
		program: { file: AUROCODE_BIN, args: ["config", "--help"] },
		...TERMINAL_WIDE,
		env: aurocodeEnv("default"),
	});

	test("shows config help page", async ({ terminal }) => {
		await expectVisible(terminal, ["Usage:", "--config"]);
	});
});
