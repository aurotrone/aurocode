import { join } from "node:path";
import { resolveAurocodeDataDir } from "@aurocode/core";
import { getCliBuildInfo } from "../utils/common";

/**
 * The CLI log file: `AUROCODE_LOG_PATH` when set, otherwise
 * `<data dir>/logs/<cli name>.log`. The CLI logger writes here by default and
 * `aurocode doctor` reads here, so both resolve the path through this function.
 */
export function resolveCliLogPath(): string {
	return (
		process.env.AUROCODE_LOG_PATH?.trim() ||
		join(resolveAurocodeDataDir(), "logs", `${getCliBuildInfo().name}.log`)
	);
}
