import { AUROCODE_PROVIDER_REMOVED_MESSAGE, aurocodeProviderRemovedMessage } from "@shared/aurocode-provider-stage"
import type { AurocodeMessage } from "@shared/ExtensionMessage"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import ErrorRow from "./ErrorRow"

const mockSetUserOrganization = vi.hoisted(() => vi.fn())
const mockUpdateApiConfigurationProto = vi.hoisted(() => vi.fn())
const mockNavigateToSettingsModelPicker = vi.hoisted(() => vi.fn())
const mockNavigateToSettings = vi.hoisted(() => vi.fn())
const mockApiConfiguration = vi.hoisted(() => ({
	planModeApiProvider: "aurocode-pass",
	actModeApiProvider: "aurocode-pass",
	planModeAurocodePassModelId: "aurocode-pass/test-plan-model",
	actModeAurocodePassModelId: "aurocode-pass/test-act-model",
}))

// Mock the auth context
vi.mock("@/context/AurocodeAuthContext", () => ({
	useAurocodeAuth: () => ({
		aurocodeUser: null,
		switchOrganization: mockSetUserOrganization,
		accountSwitch: null,
	}),
	useAurocodeSignIn: () => ({
		isLoginLoading: false,
	}),
	handleSignOut: vi.fn(),
}))

vi.mock("@/context/ExtensionStateContext", () => ({
	useExtensionState: () => ({
		apiConfiguration: mockApiConfiguration,
		mode: "act",
		providerModelsByProvider: {},
		startProviderModelsRequest: vi.fn(),
		applyProviderModelsResponse: vi.fn(),
		navigateToSettingsModelPicker: mockNavigateToSettingsModelPicker,
		navigateToSettings: mockNavigateToSettings,
	}),
}))

// Mock CreditLimitError component
vi.mock("@/components/chat/CreditLimitError", () => ({
	default: ({ message }: { message: string }) => <div data-testid="credit-limit-error">{message}</div>,
}))

// Mock EntitlementError component
vi.mock("@/components/chat/EntitlementError", () => ({
	default: ({ message }: { message: string }) => <div data-testid="entitlement-error">{message}</div>,
}))

vi.mock("@/services/grpc-client", () => ({
	AccountServiceClient: {
		setUserOrganization: mockSetUserOrganization,
	},
	ModelsServiceClient: {
		updateApiConfigurationProto: mockUpdateApiConfigurationProto,
		commitModelSelection: vi.fn().mockResolvedValue({}),
		resolveProviderModels: vi.fn().mockResolvedValue({ providerId: "aurocode", models: {} }),
	},
}))

// Mock AurocodeError
vi.mock("../../../../src/services/error/AurocodeError", () => ({
	AurocodeError: {
		parse: vi.fn(),
	},
	AurocodeErrorType: {
		Balance: "balance",
		RateLimit: "rateLimit",
		Auth: "auth",
		Entitlement: "entitlement",
		OrgAurocodePassRestriction: "orgAurocodePassRestriction",
		AurocodePassLimit: "aurocodePassLimit",
		AurocodeFreeModelLimit: "aurocodeFreeModelLimit",
		AurocodeFreePromotionEnded: "aurocodeFreePromotionEnded",
		QuotaExceeded: "quotaExceeded",
		NotFound: "notFound",
	},
	MODEL_NOT_FOUND_GUIDANCE: "Check the model ID and base URL in API Configuration settings.",
}))

describe("ErrorRow", () => {
	const mockMessage: AurocodeMessage = {
		ts: 123456789,
		type: "say",
		say: "error",
		text: "Test error message",
	}

	beforeEach(() => {
		vi.clearAllMocks()
		mockSetUserOrganization.mockResolvedValue(true)
		mockUpdateApiConfigurationProto.mockResolvedValue({})
	})

	it("renders basic error message", () => {
		render(<ErrorRow errorType="error" message={mockMessage} />)

		expect(screen.getByText("Test error message")).toBeInTheDocument()
	})

	it("shows a blocked task after the Aurocode provider removal as guidance with Open settings", () => {
		render(<ErrorRow errorType="error" message={{ ...mockMessage, text: AUROCODE_PROVIDER_REMOVED_MESSAGE }} />)

		const text = screen.getByText(AUROCODE_PROVIDER_REMOVED_MESSAGE)
		expect(text).not.toHaveClass("text-error")
		fireEvent.click(screen.getByRole("button", { name: "Open settings" }))
		expect(mockNavigateToSettings).toHaveBeenCalledWith("api-config")
	})

	it("treats a removed message led by the PostHog title the same way", () => {
		const text = aurocodeProviderRemovedMessage({
			stage: "removed",
			announcement: { title: "Aurocode credits and AurocodePass ended on May 1, 2027" },
		})
		expect(text.startsWith("Aurocode credits and AurocodePass ended on May 1, 2027. ")).toBe(true)
		render(<ErrorRow errorType="error" message={{ ...mockMessage, text }} />)
		expect(screen.getByText(text)).not.toHaveClass("text-error")
		expect(screen.getByRole("button", { name: "Open settings" })).toBeInTheDocument()
	})

	it("renders mistake limit reached error", () => {
		const mistakeMessage = { ...mockMessage, text: "Mistake limit reached" }
		render(<ErrorRow errorType="mistake_limit_reached" message={mistakeMessage} />)

		expect(screen.getByText("Mistake limit reached")).toBeInTheDocument()
	})

	it("renders diff error", () => {
		render(<ErrorRow errorType="diff_error" message={mockMessage} />)

		expect(
			screen.getByText("The model used search patterns that don't match anything in the file. Retrying..."),
		).toBeInTheDocument()
	})

	it("renders aurocodeignore error", () => {
		const aurocodeignoreMessage = { ...mockMessage, text: "/path/to/file.txt" }
		render(<ErrorRow errorType="aurocodeignore_error" message={aurocodeignoreMessage} />)

		expect(screen.getByText(/Aurocode tried to access/)).toBeInTheDocument()
		expect(screen.getByText("/path/to/file.txt")).toBeInTheDocument()
	})

	describe("API error handling", () => {
		it("renders credit limit error when balance error is detected", async () => {
			const mockAurocodeError = {
				message: "Insufficient credits",
				isErrorType: vi.fn((type) => type === "balance"),
				_error: {
					details: {
						current_balance: 0,
						total_spent: 10.5,
						total_promotions: 5.0,
						message: "You have run out of credits.",
						buy_credits_url: "https://app.aurocode.bot/dashboard",
					},
				},
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage="Insufficient credits error" errorType="error" message={mockMessage} />)

			expect(screen.getByTestId("credit-limit-error")).toBeInTheDocument()
			expect(screen.getByText("You have run out of credits.")).toBeInTheDocument()
		})

		it("does not show Aurocode credits CTA for non-Aurocode balance errors without a provider URL", async () => {
			const mockAurocodeError = {
				message: "Not enough credits available",
				providerId: "zai",
				isErrorType: vi.fn((type) => type === "balance"),
				_error: {
					code: "insufficient_credits",
					providerId: "zai",
					details: {
						current_balance: 0,
						message: "Not enough credits available",
					},
				},
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage="Insufficient credits error" errorType="error" message={mockMessage} />)

			expect(screen.queryByTestId("credit-limit-error")).not.toBeInTheDocument()
			expect(screen.getByText(/\[zai\]/)).toBeInTheDocument()
		})

		it("renders rate limit error with request ID", async () => {
			const mockAurocodeError = {
				message: "Rate limit exceeded",
				isErrorType: vi.fn((type) => type === "rateLimit"),
				_error: {
					request_id: "req_123456",
				},
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage="Rate limit exceeded" errorType="error" message={mockMessage} />)

			expect(screen.getByText("Rate limit exceeded")).toBeInTheDocument()
			expect(screen.getByText("Request ID: req_123456")).toBeInTheDocument()
		})

		it("renders quota exceeded error", async () => {
			const mockAurocodeError = {
				message: "Inference cap reached",
				isErrorType: vi.fn((type) => type === "quotaexceeded"),
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage="The message" errorType="error" message="" />)
			expect(screen.getByText("Inference cap reached")).toBeInTheDocument()
		})

		it("renders entitlement error when AurocodeError detects AurocodeNotSubscribedError", async () => {
			const cliMessage =
				"No access to AurocodePass subscription models yet. Subscribe to AurocodePass, the low cost open weights model coding plan:"
			const mockAurocodeError = {
				message: cliMessage,
				isErrorType: vi.fn((type) => type === "entitlement"),
				providerId: "aurocode-pass",
				_error: {
					message: cliMessage,
				},
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage={cliMessage} errorType="error" message={mockMessage} />)

			expect(screen.getByTestId("entitlement-error")).toBeInTheDocument()
			expect(screen.getByText(cliMessage)).toBeInTheDocument()
			expect(screen.queryByText(/\[aurocode-pass\]/i)).not.toBeInTheDocument()
		})

		it("renders entitlement error when AurocodeError detects a raw required-plan message", async () => {
			const rawMessage = "403 Error 403: the user is not subscribed to required model plan"
			const mockAurocodeError = {
				message: rawMessage,
				isErrorType: vi.fn((type) => type === "entitlement"),
				providerId: "aurocode-pass",
				_error: {
					message: rawMessage,
				},
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage={rawMessage} errorType="error" message={mockMessage} />)

			expect(screen.getByTestId("entitlement-error")).toBeInTheDocument()
			expect(screen.getByText(rawMessage)).toBeInTheDocument()
		})

		it("renders organization account AurocodePass restriction with friendly account switching copy", async () => {
			const rawMessage = "403 Error 403: organization accounts cannot use individual model inference subscriptions"
			const mockAurocodeError = {
				message: rawMessage,
				isErrorType: vi.fn((type) => type === "orgAurocodePassRestriction"),
				providerId: "aurocode",
				_error: {
					message: rawMessage,
				},
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage={rawMessage} errorType="error" message={mockMessage} />)

			expect(screen.getByTestId("org-aurocode-pass-restriction-error")).toBeInTheDocument()
			expect(screen.getByText(/Organization accounts cannot use AurocodePass subscriptions/)).toBeInTheDocument()
			expect(screen.queryByText(rawMessage)).not.toBeInTheDocument()

			fireEvent.click(screen.getByText("Switch to personal account"))

			await waitFor(() => expect(mockSetUserOrganization).toHaveBeenCalledWith())
			expect(screen.getByText("Switched to personal account")).toBeInTheDocument()
		})

		it("renders organization AurocodePass restriction when AurocodeError detects the SDK formatted message", async () => {
			const formattedMessage =
				"Organization accounts cannot use AurocodePass subscriptions. Go to /account -> change account to switch to your personal account for AurocodePass"
			const mockAurocodeError = {
				message: formattedMessage,
				isErrorType: vi.fn((type) => type === "orgAurocodePassRestriction"),
				providerId: "aurocode-pass",
				_error: {
					message: formattedMessage,
				},
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage={formattedMessage} errorType="error" message={mockMessage} />)

			expect(screen.getByTestId("org-aurocode-pass-restriction-error")).toBeInTheDocument()
			expect(screen.queryByText(formattedMessage)).not.toBeInTheDocument()
		})

		it("renders AurocodePass limit error and switches to Aurocode usage-based billing", async () => {
			const limitMessage = "You have reached your weekly Aurocodepass limit. The limit resets in 7d, please try again later."
			const mockAurocodeError = {
				message: limitMessage,
				isErrorType: vi.fn((type) => type === "aurocodePassLimit"),
				providerId: "aurocode-pass",
				_error: {
					message: limitMessage,
				},
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage={limitMessage} errorType="error" message={mockMessage} />)

			expect(screen.getByTestId("aurocode-pass-limit-error")).toBeInTheDocument()
			expect(screen.getByText(limitMessage)).toBeInTheDocument()

			fireEvent.click(screen.getByText("Switch to Usage-Based billing"))

			await waitFor(() => expect(mockUpdateApiConfigurationProto).toHaveBeenCalledTimes(1))
			const request = mockUpdateApiConfigurationProto.mock.calls[0][0]
			expect(request.apiConfiguration.planModeApiProvider).toBe("aurocode")
			expect(request.apiConfiguration.actModeApiProvider).toBe("aurocode")
			expect(request.apiConfiguration.planModeAurocodeModelId).toBeUndefined()
			expect(request.apiConfiguration.actModeAurocodeModelId).toBeUndefined()
			expect(screen.getByText("Switched to Usage-Based billing")).toBeInTheDocument()
		})

		it("renders a daily free model limit without usage-billing guidance", async () => {
			const limitMessage = "Daily free limit reached on model deepseek/deepseek-v4-flash. Try again in 23h 59m"
			const mockAurocodeError = {
				message: limitMessage,
				isErrorType: vi.fn((type) => type === "aurocodeFreeModelLimit"),
				providerId: "aurocode",
				_error: { message: limitMessage },
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage={limitMessage} errorType="error" message={mockMessage} />)

			expect(screen.getByTestId("aurocode-free-model-limit-error")).toBeInTheDocument()
			expect(screen.getByText(/You've reached today's free usage limit for this model/)).toBeInTheDocument()
			expect(screen.getByText(/Try again in 23h 59m/)).toBeInTheDocument()
			expect(screen.queryByText(limitMessage)).not.toBeInTheDocument()
			expect(screen.queryByText(/deepseek-v4-flash/i)).not.toBeInTheDocument()
			expect(screen.queryByText(/Switch to Usage-Based billing/i)).not.toBeInTheDocument()
		})

		it("renders the promotion-ended card with a route into the model picker", async () => {
			const rawMessage = "Error 404: Model not found"
			const mockAurocodeError = {
				message: rawMessage,
				isErrorType: vi.fn((type) => type === "aurocodeFreePromotionEnded"),
				providerId: "aurocode",
				modelId: "aurocode-free/glm-5",
				_error: { message: rawMessage },
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage={rawMessage} errorType="error" message={mockMessage} />)

			expect(screen.getByTestId("aurocode-free-promotion-ended-error")).toBeInTheDocument()
			expect(screen.getByText("Free model promotion ended")).toBeInTheDocument()
			expect(screen.getByText(/no longer available/)).toBeInTheDocument()
			// The raw backend message is replaced by the dedicated copy.
			expect(screen.queryByText(rawMessage)).not.toBeInTheDocument()

			fireEvent.click(screen.getByText("Select a Model"))
			expect(mockNavigateToSettingsModelPicker).toHaveBeenCalledWith({ targetSection: "api-config" })
		})

		it("renders friendly logged-out message and sign in button when user is not signed in", async () => {
			const mockAurocodeError = {
				message: "Authentication failed",
				isErrorType: vi.fn((type) => type === "auth"),
				providerId: "aurocode",
				_error: {},
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage="Authentication failed" errorType="error" message={mockMessage} />)

			expect(screen.queryByText("Authentication failed")).not.toBeInTheDocument()
			expect(screen.getByText(/Whoops looks like you're logged out/)).toBeInTheDocument()
			expect(screen.getByText("Sign in to Aurocode")).toBeInTheDocument()
		})

		it("renders a 404 as the real message plus model/endpoint guidance, never the sign-in prompt", async () => {
			const rawMessage = 'model "qwen3-coder" not found'
			const mockAurocodeError = {
				message: rawMessage,
				isErrorType: vi.fn((type) => type === "notFound"),
				providerId: "openai-compatible",
				_error: { message: rawMessage, status: 404 },
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage={rawMessage} errorType="error" message={mockMessage} />)

			expect(screen.getByText(rawMessage)).toBeInTheDocument()
			expect(screen.getByText(/The model or endpoint was not found/)).toBeInTheDocument()
			expect(screen.getByText(/Check the model ID and base URL/)).toBeInTheDocument()
			expect(screen.queryByText(/logged out/)).not.toBeInTheDocument()
			expect(screen.queryByText("Sign in to Aurocode")).not.toBeInTheDocument()
		})

		it("does not repeat guidance the host already appended to a not-found message", async () => {
			const rawMessage = "Model not found Check the model ID and base URL in API Configuration settings."
			const mockAurocodeError = {
				message: rawMessage,
				isErrorType: vi.fn((type) => type === "notFound"),
				providerId: "aurocode",
				_error: { message: rawMessage, status: 404 },
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage={rawMessage} errorType="error" message={mockMessage} />)

			expect(screen.getAllByText(/Check the model ID and base URL/)).toHaveLength(1)
			expect(screen.queryByText(/The model or endpoint was not found/)).not.toBeInTheDocument()
		})

		it("renders a 404 from the aurocode provider as the real message, not the logged-out card", async () => {
			const rawMessage = "Error 404: Model not found"
			const mockAurocodeError = {
				message: rawMessage,
				isErrorType: vi.fn((type) => type === "notFound"),
				providerId: "aurocode",
				_error: { message: rawMessage, status: 404 },
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiRequestFailedMessage={rawMessage} errorType="error" message={mockMessage} />)

			expect(screen.getByText(rawMessage)).toBeInTheDocument()
			expect(screen.queryByText(/logged out/)).not.toBeInTheDocument()
			expect(screen.queryByText("Sign in to Aurocode")).not.toBeInTheDocument()
		})

		it("renders PowerShell troubleshooting link when error mentions PowerShell", async () => {
			const mockAurocodeError = {
				message: "PowerShell is not recognized as an internal or external command",
				isErrorType: vi.fn(() => false),
				_error: {},
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(
				<ErrorRow
					apiRequestFailedMessage="PowerShell is not recognized as an internal or external command"
					errorType="error"
					message={mockMessage}
				/>,
			)

			expect(screen.getByText(/PowerShell is not recognized/)).toBeInTheDocument()
			expect(screen.getByText("troubleshooting guide")).toBeInTheDocument()
			expect(screen.getByRole("link", { name: "troubleshooting guide" })).toHaveAttribute(
				"href",
				"https://github.com/aurocode/aurocode/wiki/TroubleShooting-%E2%80%90-%22PowerShell-is-not-recognized-as-an-internal-or-external-command%22",
			)
		})

		it("handles apiReqStreamingFailedMessage instead of apiRequestFailedMessage", async () => {
			const mockAurocodeError = {
				message: "Streaming failed",
				isErrorType: vi.fn(() => false),
				_error: {},
			}

			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(mockAurocodeError as any)

			render(<ErrorRow apiReqStreamingFailedMessage="Streaming failed" errorType="error" message={mockMessage} />)

			expect(screen.getByText("Streaming failed")).toBeInTheDocument()
		})

		it("falls back to regular error message when AurocodeError.parse returns null", async () => {
			const { AurocodeError } = await import("../../../../src/services/error/AurocodeError")
			vi.mocked(AurocodeError.parse).mockReturnValue(undefined)

			render(<ErrorRow apiRequestFailedMessage="Some API error" errorType="error" message={mockMessage} />)

			// When AurocodeError.parse returns null, we display the raw error message for non-Aurocode providers
			// Since aurocodeError is undefined, isAurocodeUsageBillingProvider is false, so we show the raw apiRequestFailedMessage
			expect(screen.getByText("Some API error")).toBeInTheDocument()
		})

		it("renders regular error message when no API error messages are provided", () => {
			render(<ErrorRow errorType="error" message={mockMessage} />)

			expect(screen.getByText("Test error message")).toBeInTheDocument()
		})
	})
})
