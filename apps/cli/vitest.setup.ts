import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Unit tests (and any subprocess they spawn, via env inheritance) must never
// touch the developer's real ~/.aurocode: a test that reaches core startup can
// otherwise spawn a real hub daemon against the real discovery record, or
// trigger a real background auto-update. Point everything at a per-worker
// temp dir before any test file is imported. Tests that need specific paths
// still override these per-test.
const isolatedRoot = mkdtempSync(join(tmpdir(), "aurocode-cli-vitest-"));
process.env.AUROCODE_DIR = join(isolatedRoot, ".aurocode");
process.env.AUROCODE_DATA_DIR = join(isolatedRoot, "data");
process.env.AUROCODE_HUB_DISCOVERY_PATH = join(isolatedRoot, "hub-discovery.json");
process.env.AUROCODE_NO_AUTO_UPDATE = "1";
