/**
 * Fallback default model for the Aurocode provider. The `aurocode` provider manifest
 * in `@aurocode/llms` prefers the first entry of the Aurocode recommended-models list
 * and falls back to this id when that list is empty.
 */
export const AUROCODE_DEFAULT_MODEL_ID = "anthropic/claude-sonnet-5.5";

/**
 * The same default model expressed in Anthropic's first-party id format.
 *
 * Gateways (Aurocode, OpenRouter) address Anthropic models with a namespaced,
 * dotted id (`anthropic/claude-sonnet-5.5`); Anthropic's own API uses a bare,
 * dash-separated id (`claude-sonnet-5-5`). Derive it from
 * {@link AUROCODE_DEFAULT_MODEL_ID} so the two can never drift apart.
 */
export const ANTHROPIC_DEFAULT_MODEL_ID = AUROCODE_DEFAULT_MODEL_ID.replace(
	/^anthropic\//,
	"",
).replaceAll(".", "-");
