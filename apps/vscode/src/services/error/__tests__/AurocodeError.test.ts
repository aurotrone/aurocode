import { describe, it } from "bun:test"
import "should"
import { AurocodeError, AurocodeErrorType } from "../AurocodeError"

describe("AurocodeError", () => {
	describe("getErrorType", () => {
		it("should return QuotaExceeded when code is INFERENCE_CAP_ERROR", () => {
			const err = new AurocodeError({ message: "Inference cap reached", code: "INFERENCE_CAP_ERROR" })
			AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.QuotaExceeded)
		})

		it("should return Entitlement for the SDK AurocodePass subscription message", () => {
			const err = new AurocodeError(
				"No access to AurocodePass subscription models yet. Subscribe to AurocodePass, the low cost open weights model coding plan:",
			)

			AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.Entitlement)
		})

		it("should return Entitlement for the SDK AurocodePass subscription message with a different app URL", () => {
			const err = new AurocodeError(
				"No access to AurocodePass subscription models yet. Subscribe to AurocodePass, the low cost open weights model coding plan:",
			)

			AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.Entitlement)
		})

		it("should return Entitlement for the raw required-plan message", () => {
			const err = new AurocodeError("403 Error 403: the user is not subscribed to required model plan")

			AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.Entitlement)
		})

		it("should classify the SDK org individual subscription message separately", () => {
			const err = new AurocodeError(
				"Organization accounts cannot use AurocodePass subscriptions. Go to /account -> change account to switch to your personal account for AurocodePass",
			)

			AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.OrgAurocodePassRestriction)
		})

		it("should classify the raw organization individual subscription message separately", () => {
			const err = new AurocodeError("403 Error 403: organization accounts cannot use individual model inference subscriptions")

			AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.OrgAurocodePassRestriction)
		})

		it("should classify AurocodePass period limit messages separately", () => {
			const err = new AurocodeError(
				"You have reached your weekly Aurocodepass limit. The limit resets in 7d, please try again later.",
			)

			AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.AurocodePassLimit)
		})

		it("should classify nested AurocodePass period limit messages separately", () => {
			const err = new AurocodeError({
				message: "403 Error 403",
				error: {
					message: "You have reached your monthly AurocodePass limit. The limit resets in 12h, please try again later.",
				},
			})

			AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.AurocodePassLimit)
		})

		it("should classify daily Aurocode free model limits separately", () => {
			const err = new AurocodeError(
				"Error: Error 429: Daily free limit reached on model deepseek/deepseek-v4-flash. Try again in 23h 59m",
			)

			AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.AurocodeFreeModelLimit)
		})

		it("should classify the host-stamped promotion-ended code as AurocodeFreePromotionEnded", () => {
			// reshapeErrorForWebview stamps this code when the active model is a
			// retired aurocode-free/ id (see message-translator).
			const err = new AurocodeError({
				message: "Model not found",
				code: "aurocode_free_promotion_ended",
			})

			AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.AurocodeFreePromotionEnded)
		})

		it("should classify model-not-found for a aurocode-free model as AurocodeFreePromotionEnded", () => {
			const err = new AurocodeError({ message: "Error 404: Model not found" }, "aurocode-free/glm-5")

			AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.AurocodeFreePromotionEnded)
		})

		it("should prefer AurocodeFreePromotionEnded over Auth for a 404 with a aurocode-free model", () => {
			// A 404 falls inside the generic 401-428 auth-status range; the
			// promotion-ended classification must win.
			const err = new AurocodeError({ message: "Error 404: Model not found", status: 404 }, "aurocode-free/glm-5")

			const result = AurocodeError.getErrorType(err)
			result!.should.equal(AurocodeErrorType.AurocodeFreePromotionEnded)
		})

		it("should keep model-not-found for a non-free model on the generic path", () => {
			const err = new AurocodeError({ message: "Error 404: Model not found", status: 404 }, "deepseek/deepseek-v4-flash")

			const result = AurocodeError.getErrorType(err)
			;(result !== AurocodeErrorType.AurocodeFreePromotionEnded).should.be.true()
		})

		it("should not classify unrelated aurocode-free errors as AurocodeFreePromotionEnded", () => {
			const err = new AurocodeError({ message: "Network error: socket hang up" }, "aurocode-free/glm-5")

			const result = AurocodeError.getErrorType(err)
			;(result !== AurocodeErrorType.AurocodeFreePromotionEnded).should.be.true()
		})

		describe("HTTP status", () => {
			// A BYOK provider answering with a bare status: the message carries
			// no auth / rate-limit wording, so the status alone decides.
			const withStatus = (status: number, message = `Request failed with status code ${status}`) =>
				new AurocodeError({ message, status }, "qwen3-coder", "openai-compatible")

			it("classifies 401 and 403 as Auth", () => {
				for (const status of [401, 403]) {
					AurocodeError.getErrorType(withStatus(status))!.should.equal(AurocodeErrorType.Auth)
				}
			})

			it("leaves 407 on the generic row: the proxy rejected credentials, not the provider", () => {
				;(AurocodeError.getErrorType(withStatus(407)) === undefined).should.be.true()
			})

			it("classifies 402 as Balance, not Auth", () => {
				AurocodeError.getErrorType(withStatus(402))!.should.equal(AurocodeErrorType.Balance)
			})

			it("classifies 404, 405 and 410 as NotFound, not Auth", () => {
				for (const status of [404, 405, 410]) {
					AurocodeError.getErrorType(withStatus(status))!.should.equal(AurocodeErrorType.NotFound)
				}
			})

			it("leaves 400, 413 and 422 unclassified so the generic row shows the real status", () => {
				for (const status of [400, 413, 422]) {
					;(AurocodeError.getErrorType(withStatus(status)) === undefined).should.be.true()
				}
			})

			it("still classifies 429 by its rate-limit wording", () => {
				AurocodeError.getErrorType(withStatus(429, "Error 429: Too many requests"))!.should.equal(AurocodeErrorType.RateLimit)
			})

			it("lets the HTTP status override axios' ERR_BAD_REQUEST code", () => {
				// axios stamps ERR_BAD_REQUEST on every 4xx; a 404 carrying it is
				// still a not-found answer.
				const err = new AurocodeError({
					message: "Request failed with status code 404",
					status: 404,
					code: "ERR_BAD_REQUEST",
				})

				AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.NotFound)
			})

			it("keeps ERR_BAD_REQUEST without a status as Auth", () => {
				const err = new AurocodeError({ message: "Request failed", code: "ERR_BAD_REQUEST" })

				AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.Auth)
			})

			it("keeps message-based auth detection for status-less errors", () => {
				AurocodeError.getErrorType(new AurocodeError("Invalid API key"))!.should.equal(AurocodeErrorType.Auth)
			})

			it("keeps message-based auth detection for statuses outside the dedicated sets", () => {
				// Gemini answers an invalid key with HTTP 400, not 401; only the
				// wording identifies it as a credential problem.
				const err = new AurocodeError(
					{ message: "API key not valid. Please pass a valid API key.", status: 400 },
					"gemini-2.5-pro",
					"gemini",
				)

				AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.Auth)
			})

			it("classifies a serialized 404 payload parsed by the webview as NotFound", () => {
				// llama-swap answers 404 for a model id it no longer serves.
				const payload = JSON.stringify({
					message: 'model "qwen3-coder" not found',
					status: 404,
					providerId: "openai-compatible",
				})

				const err = AurocodeError.parse(payload)!
				AurocodeError.getErrorType(err)!.should.equal(AurocodeErrorType.NotFound)
				err.isErrorType(AurocodeErrorType.Auth).should.be.false()
			})
		})
	})
})
