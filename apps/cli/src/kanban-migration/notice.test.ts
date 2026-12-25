import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	getAurocodeCliMigrationNotice,
	isAurocodeCliNoticeShown,
	markAurocodeCliMigrationNoticeShown,
	resolveCliNoticeStatePath,
	shouldSuppressAurocodeCliMigrationNoticeForActiveProvider,
} from "./notice";

const tempDirs: string[] = [];

function createTempDataDir(): string {
	const dir = mkdtempSync(join(tmpdir(), "aurocode-cli-notice-"));
	tempDirs.push(dir);
	return dir;
}

describe("migration notice", () => {
	afterEach(() => {
		for (const dir of tempDirs.splice(0)) {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	it("remembers a provider stage notice per stage", () => {
		const dataDir = createTempDataDir();
		const warning = "aurocode-cli-aurocode-provider-warning";
		expect(isAurocodeCliNoticeShown(warning, dataDir)).toBe(false);

		markAurocodeCliMigrationNoticeShown(dataDir, warning);

		expect(isAurocodeCliNoticeShown(warning, dataDir)).toBe(true);
		expect(
			isAurocodeCliNoticeShown("aurocode-cli-aurocode-provider-removed", dataDir),
		).toBe(false);
	});

	it("returns the notice for a fresh data dir", () => {
		const dataDir = createTempDataDir();

		expect(getAurocodeCliMigrationNotice(dataDir)?.title).toBe("Try AurocodePass");
	});

	it("shows when only the old Kanban notice was marked as shown", () => {
		const dataDir = createTempDataDir();
		const noticePath = resolveCliNoticeStatePath(dataDir);
		mkdirSync(dirname(noticePath), { recursive: true, mode: 0o700 });
		writeFileSync(
			noticePath,
			`${JSON.stringify(
				{ shown: { "aurocode-cli-tui-default": true } },
				null,
				2,
			)}\n`,
			"utf8",
		);

		expect(getAurocodeCliMigrationNotice(dataDir)?.id).toBe(
			"aurocode-cli-aurocode-pass-intro",
		);
	});

	it("does not show after every notice is marked as shown", () => {
		const dataDir = createTempDataDir();

		markAurocodeCliMigrationNoticeShown(dataDir);
		markAurocodeCliMigrationNoticeShown(dataDir, "aurocode-cli-desktop-launch");

		expect(getAurocodeCliMigrationNotice(dataDir)).toBeUndefined();
	});

	it("shows the desktop launch notice once the AurocodePass intro was shown", () => {
		const dataDir = createTempDataDir();

		markAurocodeCliMigrationNoticeShown(dataDir);

		const notice = getAurocodeCliMigrationNotice(dataDir);
		expect(notice?.id).toBe("aurocode-cli-desktop-launch");
		expect(notice?.url).toBe("https://aurocode.bot/desktop");
	});

	it("shows only one notice per launch", () => {
		const dataDir = createTempDataDir();

		expect(getAurocodeCliMigrationNotice(dataDir)?.id).toBe(
			"aurocode-cli-aurocode-pass-intro",
		);
	});

	it("marks the desktop launch notice as shown by id", () => {
		const dataDir = createTempDataDir();

		markAurocodeCliMigrationNoticeShown(dataDir);
		markAurocodeCliMigrationNoticeShown(dataDir, "aurocode-cli-desktop-launch");

		const rawState = readFileSync(resolveCliNoticeStatePath(dataDir), "utf8");
		expect(rawState).toContain('"aurocode-cli-aurocode-pass-intro": true');
		expect(rawState).toContain('"aurocode-cli-desktop-launch": true');
		expect(getAurocodeCliMigrationNotice(dataDir)).toBeUndefined();
	});

	it("shows after the notice is marked as shown when forced", () => {
		const dataDir = createTempDataDir();

		markAurocodeCliMigrationNoticeShown(dataDir);

		expect(
			getAurocodeCliMigrationNotice(dataDir, {
				AUROCODE_FORCE_AUROCODE_PASS_NOTICE: "1",
			}),
		).toBeDefined();
	});

	it("does not show when disabled through the environment", () => {
		const dataDir = createTempDataDir();

		expect(
			getAurocodeCliMigrationNotice(dataDir, {
				AUROCODE_DISABLE_AUROCODE_PASS_NOTICE: "1",
			}),
		).toBeUndefined();
	});

	it("does not show the AurocodePass intro when AurocodePass is already the active provider", () => {
		const dataDir = createTempDataDir();

		expect(
			getAurocodeCliMigrationNotice(
				dataDir,
				{},
				{ activeProviderId: "aurocode-pass" },
			)?.id,
		).toBe("aurocode-cli-desktop-launch");
	});

	it("skips the AurocodePass intro when hidden", () => {
		const dataDir = createTempDataDir();

		expect(
			getAurocodeCliMigrationNotice(dataDir, {}, { hideAurocodePass: true })?.id,
		).toBe("aurocode-cli-desktop-launch");
	});

	it("suppresses the active AurocodePass provider even when the provider id has surrounding whitespace", () => {
		expect(
			shouldSuppressAurocodeCliMigrationNoticeForActiveProvider(" aurocode-pass "),
		).toBe(true);
	});

	it("does not suppress the active AurocodePass provider when forced", () => {
		expect(
			shouldSuppressAurocodeCliMigrationNoticeForActiveProvider("aurocode-pass", {
				AUROCODE_FORCE_AUROCODE_PASS_NOTICE: "1",
			}),
		).toBe(false);
	});

	it("shows for the active AurocodePass provider when forced", () => {
		const dataDir = createTempDataDir();

		expect(
			getAurocodeCliMigrationNotice(
				dataDir,
				{ AUROCODE_FORCE_AUROCODE_PASS_NOTICE: "1" },
				{ activeProviderId: "aurocode-pass" },
			),
		).toBeDefined();
	});

	it("shows when forced even if disabled through the environment", () => {
		const dataDir = createTempDataDir();

		expect(
			getAurocodeCliMigrationNotice(dataDir, {
				AUROCODE_DISABLE_AUROCODE_PASS_NOTICE: "1",
				AUROCODE_FORCE_AUROCODE_PASS_NOTICE: "1",
			}),
		).toBeDefined();
	});

	it("marks the notice as shown", () => {
		const dataDir = createTempDataDir();

		markAurocodeCliMigrationNoticeShown(dataDir);

		const rawState = readFileSync(resolveCliNoticeStatePath(dataDir), "utf8");
		expect(rawState).toContain("aurocode-cli-aurocode-pass-intro");
		expect(getAurocodeCliMigrationNotice(dataDir)?.id).not.toBe(
			"aurocode-cli-aurocode-pass-intro",
		);
	});
});
