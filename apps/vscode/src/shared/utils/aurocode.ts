export function isAurocodeManagedProvider(provider: string | undefined) {
	return provider === "aurocode" || provider === "aurocode-pass"
}
