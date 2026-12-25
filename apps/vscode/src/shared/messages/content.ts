import type { Anthropic } from "@anthropic-ai/sdk"
import type { AurocodeMessageMetricsInfo, AurocodeMessageModelInfo } from "./metrics"

export type AurocodePromptInputContent = string

export type AurocodeMessageRole = "user" | "assistant"

export interface AurocodeReasoningDetailParam {
	type: "reasoning.text" | string
	text: string
	signature: string
	format: "anthropic-claude-v1" | string
	index: number
}

interface AurocodeSharedMessageParam {
	// The id of the response that the block belongs to
	call_id?: string
}

export const REASONING_DETAILS_PROVIDERS = ["aurocode", "openrouter"]

/**
 * An extension of Anthropic.MessageParam that includes Aurocode-specific fields: reasoning_details.
 * This ensures backward compatibility where the messages were stored in Anthropic format with additional
 * fields unknown to Anthropic SDK.
 */
export interface AurocodeTextContentBlock extends Anthropic.TextBlockParam, AurocodeSharedMessageParam {
	// reasoning_details only exists for providers listed in REASONING_DETAILS_PROVIDERS
	reasoning_details?: AurocodeReasoningDetailParam[]
	// Thought Signature associates with Gemini
	signature?: string
}

export interface AurocodeImageContentBlock extends Anthropic.ImageBlockParam, AurocodeSharedMessageParam {}

export interface AurocodeDocumentContentBlock extends Anthropic.DocumentBlockParam, AurocodeSharedMessageParam {}

export interface AurocodeUserToolResultContentBlock extends Anthropic.ToolResultBlockParam, AurocodeSharedMessageParam {}

/**
 * Assistant only content types
 */
export interface AurocodeAssistantToolUseBlock extends Anthropic.ToolUseBlockParam, AurocodeSharedMessageParam {
	// reasoning_details only exists for providers listed in REASONING_DETAILS_PROVIDERS
	reasoning_details?: unknown[] | AurocodeReasoningDetailParam[]
	// Thought Signature associates with Gemini
	signature?: string
}

export interface AurocodeAssistantThinkingBlock extends Anthropic.ThinkingBlock, AurocodeSharedMessageParam {
	// The summary items returned by OpenAI response API
	// The reasoning details that will be moved to the text block when finalized
	summary?: unknown[] | AurocodeReasoningDetailParam[]
}

export interface AurocodeAssistantRedactedThinkingBlock extends Anthropic.RedactedThinkingBlockParam, AurocodeSharedMessageParam {}

export type AurocodeToolResponseContent = AurocodePromptInputContent | Array<AurocodeTextContentBlock | AurocodeImageContentBlock>

export type AurocodeUserContent =
	| AurocodeTextContentBlock
	| AurocodeImageContentBlock
	| AurocodeDocumentContentBlock
	| AurocodeUserToolResultContentBlock

export type AurocodeAssistantContent =
	| AurocodeTextContentBlock
	| AurocodeImageContentBlock
	| AurocodeDocumentContentBlock
	| AurocodeAssistantToolUseBlock
	| AurocodeAssistantThinkingBlock
	| AurocodeAssistantRedactedThinkingBlock

export type AurocodeContent = AurocodeUserContent | AurocodeAssistantContent

/**
 * An extension of Anthropic.MessageParam that includes Aurocode-specific fields.
 * This ensures backward compatibility where the messages were stored in Anthropic format,
 * while allowing for additional metadata specific to Aurocode to avoid unknown fields in Anthropic SDK
 * added by ignoring the type checking for those fields.
 */
export interface AurocodeStorageMessage extends Anthropic.MessageParam {
	/**
	 * Response ID associated with this message
	 */
	id?: string
	role: AurocodeMessageRole
	content: AurocodePromptInputContent | AurocodeContent[]
	/**
	 * NOTE: model information used when generating this message.
	 * Internal use for message conversion only.
	 * MUST be removed before sending message to any LLM provider.
	 */
	modelInfo?: AurocodeMessageModelInfo
	/**
	 * LLM operational and performance metrics for this message
	 * Includes token counts, costs.
	 */
	metrics?: AurocodeMessageMetricsInfo
	/**
	 * Timestamp of when the message was created
	 */
	ts?: number
}

/**
 * Converts AurocodeStorageMessage to Anthropic.MessageParam by removing Aurocode-specific fields
 * Aurocode-specific fields (like modelInfo, reasoning_details) are properly omitted.
 */
export function convertAurocodeStorageToAnthropicMessage(
	aurocodeMessage: AurocodeStorageMessage,
	provider = "anthropic",
): Anthropic.MessageParam {
	const { role, content } = aurocodeMessage

	// Handle string content - fast path
	if (typeof content === "string") {
		return { role, content }
	}

	// Removes thinking block that has no signature (invalid thinking block that's incompatible with Anthropic API)
	const filteredContent = content.filter((b) => b.type !== "thinking" || !!b.signature)

	// Handle array content - strip Aurocode-specific fields for non-reasoning_details providers
	const shouldCleanContent = !REASONING_DETAILS_PROVIDERS.includes(provider)
	const cleanedContent = shouldCleanContent
		? filteredContent.map(cleanContentBlock)
		: (filteredContent as Anthropic.MessageParam["content"])

	return { role, content: cleanedContent }
}

/**
 * Aurocode stores images as base64, so an image block's source is always a base64 source.
 * The Anthropic SDK types the source as a Base64ImageSource | URLImageSource union, so this
 * narrows to the base64 variant for the transform layer. URL sources are not produced by Aurocode,
 * so they degrade to empty values rather than throwing.
 */
export function getBase64ImageSource(source: Anthropic.ImageBlockParam["source"]): { mediaType: string; data: string } {
	if (source.type === "base64") {
		return { mediaType: source.media_type, data: source.data }
	}
	return { mediaType: "", data: "" }
}

/**
 * Builds a base64 data URL from an image block's source. See getBase64ImageSource.
 */
export function getImageDataUrl(source: Anthropic.ImageBlockParam["source"]): string {
	const { mediaType, data } = getBase64ImageSource(source)
	return `data:${mediaType};base64,${data}`
}

/**
 * Clean a content block by removing Aurocode-specific fields and returning only Anthropic-compatible fields
 */
export function cleanContentBlock(block: AurocodeContent): Anthropic.ContentBlock {
	// Fast path: if no Aurocode-specific fields exist, return as-is
	const hasAurocodeFields =
		"reasoning_details" in block ||
		"call_id" in block ||
		"summary" in block ||
		(block.type !== "thinking" && "signature" in block)

	if (!hasAurocodeFields) {
		return block as Anthropic.ContentBlock
	}

	// Removes Aurocode-specific fields & the signature field that's added for Gemini.
	const { reasoning_details, call_id, summary, ...rest } = block as any

	// Remove signature from non-thinking blocks that were added for Gemini
	if (block.type !== "thinking" && rest.signature) {
		rest.signature = undefined
	}

	return rest satisfies Anthropic.ContentBlock
}
