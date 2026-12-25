/**
 * List of email domains that are considered trusted testers for Aurocode.
 */
const AUROCODE_TRUSTED_TESTER_DOMAINS = ["fibilabs.tech"]

/**
 * Checks if the given email belongs to a Aurocode bot user.
 * E.g. Emails ending with @aurocode.bot
 */
function isAurocodeBotUser(email: string): boolean {
	return email.endsWith("@aurocode.bot")
}

export function isAurocodeInternalTester(email: string): boolean {
	return isAurocodeBotUser(email) || AUROCODE_TRUSTED_TESTER_DOMAINS.some((d) => email.endsWith(`@${d}`))
}
