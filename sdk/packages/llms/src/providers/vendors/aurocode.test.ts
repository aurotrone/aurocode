import type {
	GatewayProviderContext,
	GatewayResolvedProviderConfig,
	GatewayStreamRequest,
} from "@aurocode/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { composeAiSdkProviderOptions } from "../routing/provider-options";
import { createAurocode, createAurocodeProviderModule } from "./aurocode";

describe("createAurocode", () => {
	const fetchMock = vi.fn<typeof fetch>();

	beforeEach(() => {
		fetchMock.mockReset();
	});

	it("exposes web search as a provider-defined client tool", () => {
		const aurocode = createAurocode({
			apiKey: "test-key",
			baseURL: "https://api.aurocode.bot/api/v1",
			fetch: fetchMock,
		});

		const tool = aurocode.tools.webSearch();

		expect(tool.type).toBe("provider");
		expect(tool.id).toBe("aurocode.web_search");
		expect(tool.execute).toBeTypeOf("function");
	});

	it("executes web search through the Aurocode search endpoint", async () => {
		fetchMock.mockResolvedValue(
			new Response(
				JSON.stringify({
					data: {
						results: [{ title: "Aurocode", url: "https://aurocode.bot" }],
					},
				}),
				{ status: 200 },
			),
		);
		const aurocode = createAurocode({
			apiKey: "test-key",
			baseURL: "https://api.aurocode.bot/api/v1/",
			fetch: fetchMock,
		});
		const tool = aurocode.tools.webSearch({
			allowedDomains: [" aurocode.bot ", ""],
		});

		const result = await tool.execute?.(
			{ query: "latest Aurocode release" },
			{
				toolCallId: "call-1",
				messages: [],
			},
		);

		expect(fetchMock).toHaveBeenCalledWith(
			"https://api.aurocode.bot/api/v1/search/websearch",
			expect.objectContaining({
				method: "POST",
				headers: expect.objectContaining({
					Authorization: "Bearer test-key",
					"Content-Type": "application/json",
				}),
				body: JSON.stringify({
					query: "latest Aurocode release",
					allowed_domains: ["aurocode.bot"],
				}),
			}),
		);
		expect(result).toEqual({
			results: [{ title: "Aurocode", url: "https://aurocode.bot" }],
		});
	});

	it("rejects mutually exclusive domain filters before making a request", async () => {
		const aurocode = createAurocode({
			baseURL: "https://api.aurocode.bot/api/v1",
			fetch: fetchMock,
		});
		const tool = aurocode.tools.webSearch({
			allowedDomains: ["aurocode.bot"],
			blockedDomains: ["example.com"],
		});

		await expect(
			tool.execute?.(
				{ query: "Aurocode" },
				{ toolCallId: "call-1", messages: [] },
			),
		).rejects.toThrow("allowed domains or blocked domains");
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it.each([
		"openai/gpt-5.4",
		"openai/o3-mini",
	])("sends max_completion_tokens for reasoning model %s", async (modelId) => {
		fetchMock.mockResolvedValue(jsonCompletionResponse(modelId));
		const aurocode = createAurocode({
			apiKey: "test-key",
			baseURL: "https://api.aurocode.bot/api/v1",
			fetch: fetchMock,
		});

		await aurocode(modelId).doGenerate({
			prompt: [{ role: "user", content: [{ type: "text", text: "hi" }] }],
			maxOutputTokens: 8_192,
		});

		const body = capturedRequestBody(fetchMock);
		expect(body).toMatchObject({
			model: modelId,
			max_completion_tokens: 8_192,
		});
		expect(body).not.toHaveProperty("max_tokens");
	});

	it.each([
		"aurocode",
		"aurocode-pass",
	])("routes composed %s gateway reasoning onto the request body", async (providerId) => {
		const modelId = "anthropic/claude-sonnet-4-5";
		fetchMock.mockResolvedValue(jsonCompletionResponse(modelId));
		const module = await createAurocodeProviderModule(
			{
				providerId,
				apiKey: "test-key",
				baseUrl: "https://api.aurocode.bot/api/v1",
				fetch: fetchMock,
			} as unknown as GatewayResolvedProviderConfig,
			{ provider: { id: providerId } } as never,
		);
		const model = module.operations.language(modelId) as {
			doGenerate: (options: unknown) => Promise<unknown>;
		};

		// Cross-layer contract: option routing must emit gateway reasoning into
		// the providerOptions bucket the shared "aurocode" AI SDK provider reads.
		// Both gateway ids ("aurocode" and "aurocode-pass") hit the same Aurocode API
		// through this provider, so their options key to the "aurocode" bucket.
		// Uses an explicit budget because effort-based reasoning is portable
		// and travels via the AI SDK top-level option, not provider options.
		const request: GatewayStreamRequest = {
			providerId,
			modelId,
			messages: [
				{
					id: "msg-1",
					role: "user",
					content: [{ type: "text", text: "hi" }],
					createdAt: 0,
				},
			],
			reasoning: { enabled: true, budgetTokens: 2048 },
		};
		const context = {
			provider: {
				id: providerId,
				name: providerId,
				defaultModelId: modelId,
				models: [],
				metadata: {
					routing: {
						reasoning: {
							format: "anthropic-thinking",
							routes: [{ matcher: "anthropic-compatible" }],
						},
					},
				},
			},
			model: {
				id: modelId,
				name: modelId,
				providerId,
				metadata: { family: "claude-sonnet" },
			},
			config: { providerId },
		} as GatewayProviderContext;

		await model.doGenerate({
			prompt: [{ role: "user", content: [{ type: "text", text: "hi" }] }],
			providerOptions: composeAiSdkProviderOptions(request, context),
		});

		const body = capturedRequestBody(fetchMock);
		expect(body.reasoning).toEqual({ enabled: true, max_tokens: 2048 });
	});

	// Commit-message generation streams (`createMessage`) while other callers
	// may generate, and the gateway gates free models on both requests.
	it.each([
		["aurocode", "doGenerate"],
		["aurocode", "doStream"],
		["aurocode-pass", "doGenerate"],
		["aurocode-pass", "doStream"],
	] as const)("sends the resolved %s surface headers on the wire (%s)", async (providerId, operation) => {
		const modelId = "deepseek/deepseek-v4-flash";
		fetchMock.mockResolvedValue(
			operation === "doStream"
				? sseCompletionResponse(modelId)
				: jsonCompletionResponse(modelId),
		);
		// The headers a caller puts on the ProviderConfig — for Aurocode billing
		// providers these are the surface identity headers produced by
		// `resolveProviderRequestHeaders`, and the gateway rejects free models
		// without them.
		const module = await createAurocodeProviderModule(
			{
				providerId,
				apiKey: "test-key",
				baseUrl: "https://api.aurocode.bot/api/v1",
				fetch: fetchMock,
				headers: {
					"HTTP-Referer": "https://aurocode.bot",
					"X-Title": "Aurocode",
					"X-CLIENT-TYPE": "VSCode Extension",
					"X-CLIENT-VERSION": "4.1.16",
					"User-Agent": "Aurocode/4.1.16",
				},
			} as unknown as GatewayResolvedProviderConfig,
			{ provider: { id: providerId } } as never,
		);
		const model = module.operations.language(modelId) as {
			doGenerate: (options: unknown) => Promise<unknown>;
			doStream: (
				options: unknown,
			) => Promise<{ stream: ReadableStream<unknown> }>;
		};
		const options = {
			prompt: [{ role: "user", content: [{ type: "text", text: "hi" }] }],
		};

		if (operation === "doStream") {
			const { stream } = await model.doStream(options);
			const reader = stream.getReader();
			while (!(await reader.read()).done) {
				// drain so the request completes
			}
		} else {
			await model.doGenerate(options);
		}

		expect(fetchMock).toHaveBeenCalledOnce();
		expect(capturedRequestBody(fetchMock).stream ?? false).toBe(
			operation === "doStream",
		);
		const headers = capturedRequestHeaders(fetchMock);
		expect(headers).toMatchObject({
			"http-referer": "https://aurocode.bot",
			"x-title": "Aurocode",
			"x-client-type": "VSCode Extension",
			"x-client-version": "4.1.16",
		});
		// The AI SDK appends its own runtime tokens to User-Agent, so the
		// caller's value leads rather than being the whole header.
		expect(headers["user-agent"]).toMatch(/^Aurocode\/4\.1\.16\b/);
	});

	it("keeps max_tokens for non-reasoning models", async () => {
		const modelId = "anthropic/claude-sonnet-4.6";
		fetchMock.mockResolvedValue(jsonCompletionResponse(modelId));
		const aurocode = createAurocode({
			apiKey: "test-key",
			baseURL: "https://api.aurocode.bot/api/v1",
			fetch: fetchMock,
		});

		await aurocode(modelId).doGenerate({
			prompt: [{ role: "user", content: [{ type: "text", text: "hi" }] }],
			maxOutputTokens: 8_192,
		});

		const body = capturedRequestBody(fetchMock);
		expect(body).toMatchObject({ model: modelId, max_tokens: 8_192 });
		expect(body).not.toHaveProperty("max_completion_tokens");
	});
});

function capturedRequestHeaders(
	fetchMock: ReturnType<typeof vi.fn<typeof fetch>>,
): Record<string, string> {
	const [input, init] = fetchMock.mock.calls[0] ?? [];
	const headers = new Headers(
		(init?.headers ?? (input as Request | undefined)?.headers) as
			| HeadersInit
			| undefined,
	);
	return Object.fromEntries(headers.entries());
}

function capturedRequestBody(
	fetchMock: ReturnType<typeof vi.fn<typeof fetch>>,
): Record<string, unknown> {
	const init = fetchMock.mock.calls[0]?.[1];
	return JSON.parse(String(init?.body)) as Record<string, unknown>;
}

function sseCompletionResponse(modelId: string): Response {
	const events = [
		`data: ${JSON.stringify({
			id: "chatcmpl-test",
			created: 0,
			model: modelId,
			choices: [{ index: 0, delta: { role: "assistant", content: "OK" } }],
		})}`,
		`data: ${JSON.stringify({
			id: "chatcmpl-test",
			created: 0,
			model: modelId,
			choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
			usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
		})}`,
		"data: [DONE]",
		"",
	].join("\n\n");
	return new Response(events, {
		status: 200,
		headers: { "content-type": "text/event-stream" },
	});
}

function jsonCompletionResponse(modelId: string): Response {
	return new Response(
		JSON.stringify({
			id: "chatcmpl-test",
			created: 0,
			model: modelId,
			choices: [
				{
					index: 0,
					message: { role: "assistant", content: "OK" },
					finish_reason: "stop",
				},
			],
			usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
		}),
		{ status: 200, headers: { "content-type": "application/json" } },
	);
}
