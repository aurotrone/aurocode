import { StringRequest } from "@shared/proto/aurocode/common"
import { UiServiceClient } from "@/services/grpc-client"

// AurocodePass subscription signup page in the dashboard (requires auth).
const AUROCODE_PASS_SUBSCRIBE_PATH = "/onboarding/individual-plan"
const AUROCODE_PASS_USAGE_PATH = "/dashboard/subscription"
export const DEFAULT_APP_BASE_URL = "https://app.aurocode.bot"

// Module-level so the pending intent survives OnboardingView unmounting: handleAuthCallback
// completes the welcome view (unmounting onboarding) before it pushes the auth-status update
// that sets aurocodeUser, so this must outlive the component to fire the redirect.
let pendingAurocodePassSubscribe = false

export function setPendingAurocodePassSubscribe(pending: boolean): void {
	pendingAurocodePassSubscribe = pending
}

// Appends a dashboard path to the app base URL, preserving any path prefix in
// the base (new URL(path, base) would drop it for leading-slash paths).
function joinAppBaseUrl(appBaseUrl: string | undefined, path: string): string {
	const baseUrl = appBaseUrl || DEFAULT_APP_BASE_URL
	return `${baseUrl.replace(/\/+$/, "")}${path}`
}

// Opens the AurocodePass subscription page once a pending signup is authenticated (guarded so it fires once).
export function openAurocodePassSubscriptionIfPending(appBaseUrl: string | undefined): void {
	if (!pendingAurocodePassSubscribe) {
		return
	}
	pendingAurocodePassSubscribe = false
	UiServiceClient.openUrl(StringRequest.create({ value: joinAppBaseUrl(appBaseUrl, AUROCODE_PASS_SUBSCRIBE_PATH) })).catch((err) =>
		console.error("Failed to open AurocodePass subscription page:", err),
	)
}

export function buildAurocodePassSubscriptionPageUrl(appBaseUrl: string | undefined): string {
	// AurocodePass always bills the personal account, so force the personal
	// dashboard context for org-context users (matches EntitlementError and
	// the CLI's subscription links).
	return `${joinAppBaseUrl(appBaseUrl, AUROCODE_PASS_USAGE_PATH)}?personal=true`
}

// Signup/subscribe page for users who don't have a AurocodePass subscription yet.
export function buildAurocodePassSubscribeUrl(appBaseUrl: string | undefined): string {
	return joinAppBaseUrl(appBaseUrl, AUROCODE_PASS_SUBSCRIBE_PATH)
}
