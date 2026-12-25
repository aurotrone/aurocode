import { describe, expect, it } from "vitest";
import {
	AUROCODE_PROVIDER_ANNOUNCEMENT_URL,
	AUROCODE_PROVIDER_REFUNDS_URL,
	aurocodeProviderCapabilities,
	aurocodeProviderStageNotice,
	aurocodeProviderStageTitle,
	resolveAurocodeProviderStage,
} from "./aurocode-provider-stage";

const payload = {
	title: " Title ",
	message: " Message ",
	supportUrl: "https://example.com/support",
};

describe("resolveAurocodeProviderStage", () => {
	it.each([
		false,
		undefined,
		null,
		"",
	])("returns no stage when the flag is off (%s)", (variant) => {
		expect(resolveAurocodeProviderStage(variant, payload)).toBeUndefined();
	});

	it.each([
		["paused", "paused"],
		["warning", "warning"],
		["removed", "removed"],
		[true, "paused"],
		["unknown", "paused"],
	])("maps variant %s to %s", (variant, stage) => {
		expect(resolveAurocodeProviderStage(variant)).toEqual({ stage });
	});

	it("accepts a JSON payload and trims the copy", () => {
		expect(
			resolveAurocodeProviderStage("warning", JSON.stringify(payload)),
		).toEqual({
			stage: "warning",
			announcement: {
				title: "Title",
				message: "Message",
				supportUrl: "https://example.com/support",
			},
		});
	});

	it.each([
		[{ ...payload, title: " " }, "title"],
		[{ ...payload, message: 3 }, "message"],
		[{ ...payload, supportUrl: "http://example.com" }, "supportUrl"],
		[{ ...payload, supportUrl: "https://user:pass@example.com" }, "supportUrl"],
		[{ ...payload, supportUrl: "javascript:alert(1)" }, "supportUrl"],
	] as const)("drops only the invalid field %#", (invalid, field) => {
		const announcement = resolveAurocodeProviderStage(
			"warning",
			invalid,
		)?.announcement;
		expect(announcement).not.toHaveProperty(field);
		expect(Object.keys(announcement ?? {})).toHaveLength(2);
	});

	it("keeps the stage with a malformed payload", () => {
		expect(resolveAurocodeProviderStage("removed", "not json")).toEqual({
			stage: "removed",
		});
	});
});

describe("aurocodeProviderCapabilities", () => {
	it("opens everything without a stage and closes more at each stage", () => {
		expect(aurocodeProviderCapabilities(undefined)).toEqual({
			canSignUp: true,
			canPurchase: true,
			canStartCloud: true,
			showNotice: false,
			canUseAurocodeProvider: true,
			canUseConnectors: true,
		});
		expect(aurocodeProviderCapabilities({ stage: "paused" })).toMatchObject({
			canSignUp: false,
			showNotice: false,
			canUseAurocodeProvider: true,
		});
		expect(aurocodeProviderCapabilities({ stage: "warning" })).toMatchObject({
			showNotice: true,
			canUseAurocodeProvider: true,
		});
		expect(aurocodeProviderCapabilities({ stage: "removed" })).toMatchObject({
			showNotice: true,
			canUseAurocodeProvider: false,
			canUseConnectors: false,
		});
	});
});

describe("aurocodeProviderStageNotice", () => {
	it.each([
		undefined,
		{ stage: "paused" } as const,
	])("has no notice for %s", (state) => {
		expect(aurocodeProviderStageNotice(state, "tasks")).toBeUndefined();
	});

	it("uses the built-in copy and links", () => {
		const warning = aurocodeProviderStageNotice({ stage: "warning" }, "tasks");
		expect(warning).toMatchObject({
			stage: "warning",
			title: aurocodeProviderStageTitle("warning"),
			announcementUrl: AUROCODE_PROVIDER_ANNOUNCEMENT_URL,
			refundsUrl: AUROCODE_PROVIDER_REFUNDS_URL,
		});
		expect(warning?.message).toContain(
			`read full announcement and timeline here: ${AUROCODE_PROVIDER_ANNOUNCEMENT_URL}\n\n`,
		);
		expect(warning?.message).toContain("Your local tasks will stay available.");
		expect(
			aurocodeProviderStageNotice({ stage: "warning" }, "conversations")?.message,
		).toContain("Your local conversations and projects will stay available.");
		const removed = aurocodeProviderStageNotice(
			{ stage: "removed" },
			"conversations",
		);
		expect(removed?.title).toContain("ended on");
		expect(removed?.message).toContain("Your conversations and settings");
	});

	it("names the payload title in removed-stage messages", () => {
		const state = resolveAurocodeProviderStage("removed", {
			title: "Aurocode ended on May 1.",
		});
		expect(aurocodeProviderStageTitle("removed", state)).toBe(
			"Aurocode ended on May 1",
		);
		// A title for another stage does not leak in.
		expect(aurocodeProviderStageTitle("warning", state)).toBe(
			aurocodeProviderStageTitle("warning"),
		);
	});

	it("lets the payload override the title, message and announcement link", () => {
		expect(
			aurocodeProviderStageNotice(
				resolveAurocodeProviderStage("warning", payload),
				"tasks",
			),
		).toMatchObject({
			title: "Title",
			message: "Message",
			announcementUrl: "https://example.com/support",
			refundsUrl: AUROCODE_PROVIDER_REFUNDS_URL,
		});
	});
});
