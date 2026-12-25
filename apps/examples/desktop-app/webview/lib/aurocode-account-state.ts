// Shared between the sidecar (which produces this result) and the webview
// (which consumes it), like the desktop transport types.

/**
 * Typed result the `aurocode_account` sidecar command returns when no Aurocode
 * account credentials exist. Being signed out is an expected state, so it
 * travels as a structured response instead of a thrown error: it must not be
 * reported to error telemetry or rendered as a raw error string.
 */
export const AUROCODE_ACCOUNT_NOT_AUTHENTICATED_CODE =
	"ACCOUNT_NOT_AUTHENTICATED" as const;

export type AurocodeAccountNotAuthenticatedResult = {
	signedIn: false;
	code: typeof AUROCODE_ACCOUNT_NOT_AUTHENTICATED_CODE;
};

export const AUROCODE_ACCOUNT_NOT_AUTHENTICATED_RESULT: AurocodeAccountNotAuthenticatedResult =
	{
		signedIn: false,
		code: AUROCODE_ACCOUNT_NOT_AUTHENTICATED_CODE,
	};

export function isAurocodeAccountNotAuthenticatedResult(
	value: unknown,
): value is AurocodeAccountNotAuthenticatedResult {
	return (
		typeof value === "object" &&
		value !== null &&
		(value as AurocodeAccountNotAuthenticatedResult).code ===
			AUROCODE_ACCOUNT_NOT_AUTHENTICATED_CODE &&
		(value as AurocodeAccountNotAuthenticatedResult).signedIn === false
	);
}
