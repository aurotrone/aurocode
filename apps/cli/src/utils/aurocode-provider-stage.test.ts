import {
	AUROCODE_PROVIDER_ANNOUNCEMENT_URL,
	AUROCODE_PROVIDER_END_DATE,
	AUROCODE_PROVIDER_REFUNDS_URL,
} from "@aurocode/shared";
import { describe, expect, it } from "vitest";
import {
	AUROCODE_PROVIDER_REMOVED_GUIDANCE,
	AurocodeProviderRemovedError,
	aurocodeProviderRemovedMessage,
	getAurocodeProviderStageNotice,
	isAurocodeProviderRemoved,
} from "./aurocode-provider-stage";

describe("isAurocodeProviderRemoved", () => {
	it.each(["aurocode", "aurocode-pass"])("blocks only removed %s", (provider) => {
		expect(isAurocodeProviderRemoved(provider, { stage: "warning" })).toBe(false);
		expect(isAurocodeProviderRemoved(provider, { stage: "removed" })).toBe(true);
		expect(isAurocodeProviderRemoved("anthropic", { stage: "removed" })).toBe(
			false,
		);
	});

	it("uses a typed error with the guidance", () => {
		const error = new AurocodeProviderRemovedError();
		expect(error).toBeInstanceOf(AurocodeProviderRemovedError);
		expect(error.message).toBe(
			`Aurocode credits and AurocodePass ended on ${AUROCODE_PROVIDER_END_DATE}. Choose another provider with /settings or \`aurocode auth\` to continue. Your tasks and settings are not affected.`,
		);
	});

	it("leads with the PostHog title when one is set", () => {
		const stage = {
			stage: "removed",
			announcement: {
				title: "Aurocode credits and AurocodePass ended on May 1, 2027",
			},
		} as const;
		expect(aurocodeProviderRemovedMessage(stage)).toBe(
			`Aurocode credits and AurocodePass ended on May 1, 2027. ${AUROCODE_PROVIDER_REMOVED_GUIDANCE}`,
		);
		expect(new AurocodeProviderRemovedError(stage).message).toBe(
			aurocodeProviderRemovedMessage(stage),
		);
	});
});

describe("getAurocodeProviderStageNotice", () => {
	it("shows only for Aurocode providers in the warning and removed stages", () => {
		expect(
			getAurocodeProviderStageNotice("anthropic", { stage: "warning" }),
		).toBeUndefined();
		expect(
			getAurocodeProviderStageNotice("aurocode", { stage: "paused" }),
		).toBeUndefined();
		expect(
			getAurocodeProviderStageNotice("aurocode-pass", { stage: "removed" }),
		).toMatchObject({
			id: "aurocode-cli-aurocode-provider-removed",
			title: `Aurocode credits and AurocodePass ended on ${AUROCODE_PROVIDER_END_DATE}`,
			providerStage: "removed",
		});
	});

	it("uses the shared copy and links, with payload overrides", () => {
		expect(getAurocodeProviderStageNotice("aurocode", { stage: "warning" })).toEqual({
			id: "aurocode-cli-aurocode-provider-warning",
			title: `Aurocode credits and AurocodePass end on ${AUROCODE_PROVIDER_END_DATE}`,
			body: expect.stringContaining(
				`here: ${AUROCODE_PROVIDER_ANNOUNCEMENT_URL}\n\nYou can keep using your Aurocode account until ${AUROCODE_PROVIDER_END_DATE}.`,
			),
			url: AUROCODE_PROVIDER_ANNOUNCEMENT_URL,
			openLabel: "Read the announcement",
			refundsUrl: AUROCODE_PROVIDER_REFUNDS_URL,
			anyView: true,
			providerStage: "warning",
		});
		const notice = getAurocodeProviderStageNotice("aurocode", {
			stage: "warning",
			announcement: {
				message: "Custom",
				supportUrl: "https://example.com/support",
			},
		});
		expect(notice).toMatchObject({
			title: `Aurocode credits and AurocodePass end on ${AUROCODE_PROVIDER_END_DATE}`,
			body: "Custom",
			url: "https://example.com/support",
			refundsUrl: AUROCODE_PROVIDER_REFUNDS_URL,
		});
	});
});
