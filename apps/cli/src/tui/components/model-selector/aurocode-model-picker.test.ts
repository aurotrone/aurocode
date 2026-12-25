import { describe, expect, it } from "vitest";
import {
	buildFeaturedModelEntries,
	AUROCODE_PASS_FREE_SECTION_DESCRIPTION,
	freeTierDescriptionFor,
} from "./aurocode-model-entries";

const model = (id: string) => ({ id, name: id, description: "", tags: [] });

describe("aurocode model picker entries", () => {
	it("builds Recommended/Free sections for the aurocode provider", () => {
		const entries = buildFeaturedModelEntries("aurocode", {
			recommended: [model("anthropic/claude-sonnet-5")],
			free: [model("deepseek/deepseek-v4-flash")],
			aurocodePass: [model("aurocode-pass/glm-5.1")],
		});

		expect(entries).toEqual([
			{
				kind: "model",
				model: model("anthropic/claude-sonnet-5"),
				tier: "recommended",
			},
			{
				kind: "model",
				model: model("deepseek/deepseek-v4-flash"),
				tier: "free",
			},
			{ kind: "browse" },
		]);
	});

	it("builds Subscribed/Free sections for the aurocode-pass provider", () => {
		const entries = buildFeaturedModelEntries("aurocode-pass", {
			recommended: [model("anthropic/claude-sonnet-5")],
			free: [model("deepseek/deepseek-v4-flash")],
			aurocodePass: [model("aurocode-pass/glm-5.1"), model("aurocode-pass/kimi-k2.6")],
		});

		expect(entries).toEqual([
			{ kind: "model", model: model("aurocode-pass/glm-5.1"), tier: "subscribed" },
			{
				kind: "model",
				model: model("aurocode-pass/kimi-k2.6"),
				tier: "subscribed",
			},
			{
				kind: "model",
				model: model("deepseek/deepseek-v4-flash"),
				tier: "free",
			},
		]);
	});

	it("adds the browse-all escape when the aurocodePass bucket is empty", () => {
		// The fetch fell back to the bundled list (no pass models); the sections
		// alone would leave a subscriber able to pick only free models.
		const entries = buildFeaturedModelEntries("aurocode-pass", {
			recommended: [],
			free: [model("deepseek/deepseek-v4-flash")],
			aurocodePass: [],
		});

		expect(entries).toEqual([
			{
				kind: "model",
				model: model("deepseek/deepseek-v4-flash"),
				tier: "free",
			},
			{ kind: "browse" },
		]);
	});

	it("attaches the quota explainer only to the AurocodePass picker's free section", () => {
		const data = {
			recommended: [model("anthropic/claude-sonnet-5")],
			free: [model("deepseek/deepseek-v4-flash")],
			aurocodePass: [model("aurocode-pass/glm-5.1")],
		};

		expect(
			freeTierDescriptionFor(buildFeaturedModelEntries("aurocode-pass", data)),
		).toBe(AUROCODE_PASS_FREE_SECTION_DESCRIPTION);
		expect(
			freeTierDescriptionFor(buildFeaturedModelEntries("aurocode", data)),
		).toBe(undefined);
	});
});
