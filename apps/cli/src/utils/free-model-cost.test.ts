import type { AgentEvent } from "@aurocode/core";
import { setAurocodeClientIdentity } from "@aurocode/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerAurocodeClientIdentity } from "./aurocode-client-identity";
import {
	clearAurocodeFreeModelCostCache,
	shouldZeroAurocodeFreeModelCost,
	zeroCliAgentEventCost,
	zeroCliUsageCost,
} from "./free-model-cost";

afterEach(() => {
	clearAurocodeFreeModelCostCache();
	setAurocodeClientIdentity(undefined);
	vi.unstubAllGlobals();
});

describe("shouldZeroAurocodeFreeModelCost", () => {
	it("uses the Aurocode free model list", async () => {
		const fetchMock = vi.fn(
			async (_input: Parameters<typeof fetch>[0], _init?: RequestInit) => {
				return new Response(
					JSON.stringify({
						free: [{ id: "deepseek/deepseek-v4-flash" }],
					}),
					{ status: 200, headers: { "content-type": "application/json" } },
				);
			},
		);
		vi.stubGlobal("fetch", fetchMock);

		await expect(
			shouldZeroAurocodeFreeModelCost({
				providerId: "aurocode",
				modelId: "deepseek/deepseek-v4-flash",
				baseUrl: "https://aurocode.test/api/v1",
			}),
		).resolves.toBe(true);

		expect(fetchMock.mock.calls[0]?.[0]).toBe(
			"https://aurocode.test/api/v1/ai/aurocode/recommended-models",
		);
	});

	it("identifies the CLI client on the free model request", async () => {
		const fetchMock = vi.fn(
			async (_input: Parameters<typeof fetch>[0], _init?: RequestInit) => {
				return new Response(JSON.stringify({ free: [] }), {
					status: 200,
					headers: { "content-type": "application/json" },
				});
			},
		);
		vi.stubGlobal("fetch", fetchMock);
		registerAurocodeClientIdentity("aurocode-cli");

		await shouldZeroAurocodeFreeModelCost({
			providerId: "aurocode",
			modelId: "deepseek/deepseek-v4-flash",
			baseUrl: "https://aurocode.test/api/v1",
		});

		expect(fetchMock.mock.calls[0]?.[1]?.headers).toMatchObject({
			"X-CLIENT-TYPE": "aurocode-cli",
		});
	});

	it("matches aurocode-free model ids from the free endpoint bucket exactly", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => {
				return new Response(
					JSON.stringify({
						free: [{ id: "aurocode-free/deepseek-v4-flash" }],
					}),
					{ status: 200, headers: { "content-type": "application/json" } },
				);
			}),
		);

		await expect(
			shouldZeroAurocodeFreeModelCost({
				providerId: "aurocode",
				modelId: "aurocode-free/deepseek-v4-flash",
				baseUrl: "https://aurocode.test/api/v1",
			}),
		).resolves.toBe(true);

		await expect(
			shouldZeroAurocodeFreeModelCost({
				providerId: "aurocode-pass",
				modelId: "deepseek-v4-flash",
				baseUrl: "https://aurocode.test/api/v1",
			}),
		).resolves.toBe(false);
	});

	it("does not zero non-Aurocode providers", async () => {
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);

		await expect(
			shouldZeroAurocodeFreeModelCost({
				providerId: "openrouter",
				modelId: "deepseek/deepseek-v4-flash",
				baseUrl: "https://aurocode.test/api/v1",
			}),
		).resolves.toBe(false);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("zeros cost of free models selected on the aurocode-pass provider", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => {
				return new Response(
					JSON.stringify({
						free: [{ id: "deepseek/deepseek-v4-flash" }],
					}),
					{ status: 200, headers: { "content-type": "application/json" } },
				);
			}),
		);

		await expect(
			shouldZeroAurocodeFreeModelCost({
				providerId: "aurocode-pass",
				modelId: "deepseek/deepseek-v4-flash",
				baseUrl: "https://aurocode.test/api/v1",
			}),
		).resolves.toBe(true);

		// subscription (aurocode-pass/...) models are not in the free bucket
		await expect(
			shouldZeroAurocodeFreeModelCost({
				providerId: "aurocode-pass",
				modelId: "aurocode-pass/glm-5.1",
				baseUrl: "https://aurocode.test/api/v1",
			}),
		).resolves.toBe(false);
	});

	it("does not match a paid model by only the final path segment", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => {
				return new Response(
					JSON.stringify({
						free: [{ id: "deepseek/deepseek-v4-flash" }],
					}),
					{ status: 200, headers: { "content-type": "application/json" } },
				);
			}),
		);

		await expect(
			shouldZeroAurocodeFreeModelCost({
				providerId: "aurocode",
				modelId: "acme/deepseek-v4-flash",
				baseUrl: "https://aurocode.test/api/v1",
			}),
		).resolves.toBe(false);
	});

	it("retries after a failed free model list fetch", async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(new Response("unavailable", { status: 503 }))
			.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						free: [{ id: "deepseek/deepseek-v4-flash" }],
					}),
					{ status: 200, headers: { "content-type": "application/json" } },
				),
			);
		vi.stubGlobal("fetch", fetchMock);

		await expect(
			shouldZeroAurocodeFreeModelCost({
				providerId: "aurocode",
				modelId: "deepseek/deepseek-v4-flash",
				baseUrl: "https://aurocode.test/api/v1",
			}),
		).resolves.toBe(false);
		await expect(
			shouldZeroAurocodeFreeModelCost({
				providerId: "aurocode",
				modelId: "deepseek/deepseek-v4-flash",
				baseUrl: "https://aurocode.test/api/v1",
			}),
		).resolves.toBe(true);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});
});

describe("zeroCliUsageCost", () => {
	it("zeros total cost while preserving token usage", () => {
		expect(
			zeroCliUsageCost(
				{
					inputTokens: 10,
					outputTokens: 5,
					totalCost: 0.001,
				},
				true,
			),
		).toEqual({
			inputTokens: 10,
			outputTokens: 5,
			totalCost: 0,
		});
	});
});

describe("zeroCliAgentEventCost", () => {
	it("zeros usage event cost fields", () => {
		const event = {
			type: "usage",
			inputTokens: 10,
			outputTokens: 5,
			cost: 0.001,
			totalCost: 0.001,
		} as AgentEvent;

		expect(zeroCliAgentEventCost(event, true)).toMatchObject({
			cost: 0,
			totalCost: 0,
		});
	});

	it("zeros done event usage cost", () => {
		const event = {
			type: "done",
			reason: "completed",
			text: "ok",
			iterations: 1,
			usage: {
				inputTokens: 10,
				outputTokens: 5,
				totalCost: 0.001,
			},
		} as AgentEvent;

		expect(zeroCliAgentEventCost(event, true)).toMatchObject({
			usage: { totalCost: 0 },
		});
	});
});
