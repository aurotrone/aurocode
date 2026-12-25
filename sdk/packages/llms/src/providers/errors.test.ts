import { describe, expect, it } from "vitest";
import { isAurocodePassLimitMessage } from "../index.browser";
import {
	extractAurocodeFreeModelLimitResetTime,
	extractAurocodePassLimitMessage,
	isAurocodeFreeModelLimitMessage,
} from "./errors";

describe("isAurocodePassLimitMessage", () => {
	it("matches the AurocodePass weekly limit message", () => {
		const message =
			"You have reached your weekly Aurocodepass limit. The limit resets in 7d, please try again later.";
		expect(isAurocodePassLimitMessage(message)).toBe(true);
	});

	it("matches the 5-hour AurocodePass limit message", () => {
		const message =
			"You have reached your 5-hour Aurocodepass limit. The limit resets in 5h, please try again later.";
		expect(isAurocodePassLimitMessage(message)).toBe(true);
	});

	it("handles tab-heavy non-matches without regex backtracking", () => {
		expect(
			isAurocodePassLimitMessage(`You have reached your\t${"\t".repeat(10_000)}`),
		).toBe(false);
		expect(
			isAurocodePassLimitMessage(`You have reached your\t-${"\t".repeat(10_000)}`),
		).toBe(false);
		expect(
			isAurocodePassLimitMessage(
				`You have reached your\t-\tAurocodepass limit.The limit resets in\t${"\t".repeat(10_000)}`,
			),
		).toBe(false);
	});
});

describe("extractAurocodePassLimitMessage", () => {
	it("extracts the AurocodePass weekly limit message", () => {
		const message =
			"You have reached your weekly Aurocodepass limit. The limit resets in 7d, please try again later.";

		const extracted = extractAurocodePassLimitMessage(`Error: ${message}`);
		expect(extracted).toBe(message);
	});

	it("extracts the 5-hour AurocodePass limit message", () => {
		const message =
			"You have reached your 5-hour Aurocodepass limit. The limit resets in 5h, please try again later.";

		const extracted = extractAurocodePassLimitMessage(`Error: ${message}`);
		expect(extracted).toBe(message);
	});
});

describe("Aurocode free model limit messages", () => {
	const message =
		"Daily free limit reached on model deepseek/deepseek-v4-flash. Try again in 23h 59m";

	it("detects the message in an HTTP error", () => {
		const error = `Error: Error 429: ${message}`;
		expect(isAurocodeFreeModelLimitMessage(error)).toBe(true);
		expect(extractAurocodeFreeModelLimitResetTime(error)).toBe("23h 59m");
	});

	it("does not match unrelated daily limits", () => {
		expect(
			isAurocodeFreeModelLimitMessage(
				"Your daily spend limit has been reached. Try again in 23h 59m",
			),
		).toBe(false);
	});
});
