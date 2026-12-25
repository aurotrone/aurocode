import { AurocodeAsk as AppAurocodeAsk, AurocodeMessage as AppAurocodeMessage, AurocodeSay as AppAurocodeSay } from "@shared/ExtensionMessage"
import { AurocodeAsk, AurocodeMessageType, AurocodeSay, AurocodeMessage as ProtoAurocodeMessage } from "@shared/proto/aurocode/ui"

// Helper function to convert AurocodeAsk string to enum
function convertAurocodeAskToProtoEnum(ask: AppAurocodeAsk | undefined): AurocodeAsk | undefined {
	if (!ask) {
		return undefined
	}

	const mapping: Record<AppAurocodeAsk, AurocodeAsk> = {
		followup: AurocodeAsk.FOLLOWUP,
		plan_mode_respond: AurocodeAsk.PLAN_MODE_RESPOND,
		act_mode_respond: AurocodeAsk.ACT_MODE_RESPOND,
		command: AurocodeAsk.COMMAND,
		command_output: AurocodeAsk.COMMAND_OUTPUT,
		completion_result: AurocodeAsk.COMPLETION_RESULT,
		tool: AurocodeAsk.TOOL,
		api_req_failed: AurocodeAsk.API_REQ_FAILED,
		resume_task: AurocodeAsk.RESUME_TASK,
		resume_completed_task: AurocodeAsk.RESUME_COMPLETED_TASK,
		mistake_limit_reached: AurocodeAsk.MISTAKE_LIMIT_REACHED,
		browser_action_launch: AurocodeAsk.BROWSER_ACTION_LAUNCH,
		use_mcp_server: AurocodeAsk.USE_MCP_SERVER,
		new_task: AurocodeAsk.NEW_TASK,
		condense: AurocodeAsk.CONDENSE,
		summarize_task: AurocodeAsk.SUMMARIZE_TASK,
		report_bug: AurocodeAsk.REPORT_BUG,
		use_subagents: AurocodeAsk.USE_SUBAGENTS,
	}

	const result = mapping[ask]
	if (result === undefined) {
	}
	return result
}

// Helper function to convert AurocodeAsk enum to string
function convertProtoEnumToAurocodeAsk(ask: AurocodeAsk): AppAurocodeAsk | undefined {
	if (ask === AurocodeAsk.UNRECOGNIZED) {
		return undefined
	}

	const mapping: Record<Exclude<AurocodeAsk, AurocodeAsk.UNRECOGNIZED>, AppAurocodeAsk> = {
		[AurocodeAsk.FOLLOWUP]: "followup",
		[AurocodeAsk.PLAN_MODE_RESPOND]: "plan_mode_respond",
		[AurocodeAsk.ACT_MODE_RESPOND]: "act_mode_respond",
		[AurocodeAsk.COMMAND]: "command",
		[AurocodeAsk.COMMAND_OUTPUT]: "command_output",
		[AurocodeAsk.COMPLETION_RESULT]: "completion_result",
		[AurocodeAsk.TOOL]: "tool",
		[AurocodeAsk.API_REQ_FAILED]: "api_req_failed",
		[AurocodeAsk.RESUME_TASK]: "resume_task",
		[AurocodeAsk.RESUME_COMPLETED_TASK]: "resume_completed_task",
		[AurocodeAsk.MISTAKE_LIMIT_REACHED]: "mistake_limit_reached",
		[AurocodeAsk.BROWSER_ACTION_LAUNCH]: "browser_action_launch",
		[AurocodeAsk.USE_MCP_SERVER]: "use_mcp_server",
		[AurocodeAsk.NEW_TASK]: "new_task",
		[AurocodeAsk.CONDENSE]: "condense",
		[AurocodeAsk.SUMMARIZE_TASK]: "summarize_task",
		[AurocodeAsk.REPORT_BUG]: "report_bug",
		[AurocodeAsk.USE_SUBAGENTS]: "use_subagents",
	}

	return mapping[ask]
}

// Helper function to convert AurocodeSay string to enum
function convertAurocodeSayToProtoEnum(say: AppAurocodeSay | undefined): AurocodeSay | undefined {
	if (!say) {
		return undefined
	}

	const mapping: Record<AppAurocodeSay, AurocodeSay> = {
		task: AurocodeSay.TASK,
		error: AurocodeSay.ERROR,
		api_req_started: AurocodeSay.API_REQ_STARTED,
		api_req_finished: AurocodeSay.API_REQ_FINISHED,
		text: AurocodeSay.TEXT,
		reasoning: AurocodeSay.REASONING,
		completion_result: AurocodeSay.COMPLETION_RESULT_SAY,
		plan_completion_result: AurocodeSay.PLAN_COMPLETION_RESULT,
		user_feedback: AurocodeSay.USER_FEEDBACK,
		user_feedback_diff: AurocodeSay.USER_FEEDBACK_DIFF,
		command: AurocodeSay.COMMAND_SAY,
		command_output: AurocodeSay.COMMAND_OUTPUT_SAY,
		tool: AurocodeSay.TOOL_SAY,
		shell_integration_warning: AurocodeSay.SHELL_INTEGRATION_WARNING,
		shell_integration_warning_with_suggestion: AurocodeSay.SHELL_INTEGRATION_WARNING,
		browser_action_launch: AurocodeSay.BROWSER_ACTION_LAUNCH_SAY,
		browser_action: AurocodeSay.BROWSER_ACTION,
		browser_action_result: AurocodeSay.BROWSER_ACTION_RESULT,
		mcp_server_request_started: AurocodeSay.MCP_SERVER_REQUEST_STARTED,
		mcp_server_response: AurocodeSay.MCP_SERVER_RESPONSE,
		mcp_notification: AurocodeSay.MCP_NOTIFICATION,
		use_mcp_server: AurocodeSay.USE_MCP_SERVER_SAY,
		diff_error: AurocodeSay.DIFF_ERROR,
		deleted_api_reqs: AurocodeSay.DELETED_API_REQS,
		aurocodeignore_error: AurocodeSay.AUROCODEIGNORE_ERROR,
		command_permission_denied: AurocodeSay.COMMAND_PERMISSION_DENIED,
		checkpoint_created: AurocodeSay.CHECKPOINT_CREATED,
		load_mcp_documentation: AurocodeSay.LOAD_MCP_DOCUMENTATION,
		info: AurocodeSay.INFO,
		hook_status: AurocodeSay.HOOK_STATUS,
		hook_output_stream: AurocodeSay.HOOK_OUTPUT_STREAM,
		conditional_rules_applied: AurocodeSay.CONDITIONAL_RULES_APPLIED,
		subagent: AurocodeSay.SUBAGENT_STATUS,
		use_subagents: AurocodeSay.USE_SUBAGENTS_SAY,
		subagent_usage: AurocodeSay.SUBAGENT_USAGE,
		compaction: AurocodeSay.COMPACTION,
		cloud_provisioning: AurocodeSay.CLOUD_PROVISIONING,
	}

	const result = mapping[say]

	return result
}

// Helper function to convert AurocodeSay enum to string
function convertProtoEnumToAurocodeSay(say: AurocodeSay): AppAurocodeSay | undefined {
	if (say === AurocodeSay.UNRECOGNIZED) {
		return undefined
	}

	const mapping: Record<Exclude<AurocodeSay, AurocodeSay.UNRECOGNIZED>, AppAurocodeSay> = {
		[AurocodeSay.TASK]: "task",
		[AurocodeSay.ERROR]: "error",
		[AurocodeSay.API_REQ_STARTED]: "api_req_started",
		[AurocodeSay.API_REQ_FINISHED]: "api_req_finished",
		[AurocodeSay.TEXT]: "text",
		[AurocodeSay.REASONING]: "reasoning",
		[AurocodeSay.COMPLETION_RESULT_SAY]: "completion_result",
		[AurocodeSay.PLAN_COMPLETION_RESULT]: "plan_completion_result",
		[AurocodeSay.USER_FEEDBACK]: "user_feedback",
		[AurocodeSay.USER_FEEDBACK_DIFF]: "user_feedback_diff",
		[AurocodeSay.COMMAND_SAY]: "command",
		[AurocodeSay.COMMAND_OUTPUT_SAY]: "command_output",
		[AurocodeSay.TOOL_SAY]: "tool",
		[AurocodeSay.SHELL_INTEGRATION_WARNING]: "shell_integration_warning",
		[AurocodeSay.BROWSER_ACTION_LAUNCH_SAY]: "browser_action_launch",
		[AurocodeSay.BROWSER_ACTION]: "browser_action",
		[AurocodeSay.BROWSER_ACTION_RESULT]: "browser_action_result",
		[AurocodeSay.MCP_SERVER_REQUEST_STARTED]: "mcp_server_request_started",
		[AurocodeSay.MCP_SERVER_RESPONSE]: "mcp_server_response",
		[AurocodeSay.MCP_NOTIFICATION]: "mcp_notification",
		[AurocodeSay.USE_MCP_SERVER_SAY]: "use_mcp_server",
		[AurocodeSay.DIFF_ERROR]: "diff_error",
		[AurocodeSay.DELETED_API_REQS]: "deleted_api_reqs",
		[AurocodeSay.AUROCODEIGNORE_ERROR]: "aurocodeignore_error",
		[AurocodeSay.COMMAND_PERMISSION_DENIED]: "command_permission_denied",
		[AurocodeSay.CHECKPOINT_CREATED]: "checkpoint_created",
		[AurocodeSay.LOAD_MCP_DOCUMENTATION]: "load_mcp_documentation",
		[AurocodeSay.INFO]: "info",
		[AurocodeSay.HOOK_STATUS]: "hook_status",
		[AurocodeSay.HOOK_OUTPUT_STREAM]: "hook_output_stream",
		[AurocodeSay.CONDITIONAL_RULES_APPLIED]: "conditional_rules_applied",
		[AurocodeSay.SUBAGENT_STATUS]: "subagent",
		[AurocodeSay.USE_SUBAGENTS_SAY]: "use_subagents",
		[AurocodeSay.SUBAGENT_USAGE]: "subagent_usage",
		[AurocodeSay.COMPACTION]: "compaction",
		[AurocodeSay.CLOUD_PROVISIONING]: "cloud_provisioning",
	}

	return mapping[say]
}

/**
 * Convert application AurocodeMessage to proto AurocodeMessage
 */
export function convertAurocodeMessageToProto(message: AppAurocodeMessage): ProtoAurocodeMessage {
	// For sending messages, we need to provide values for required proto fields
	const askEnum = message.ask ? convertAurocodeAskToProtoEnum(message.ask) : undefined
	const sayEnum = message.say ? convertAurocodeSayToProtoEnum(message.say) : undefined

	// Determine appropriate enum values based on message type
	let finalAskEnum: AurocodeAsk = AurocodeAsk.FOLLOWUP // Proto default
	let finalSayEnum: AurocodeSay = AurocodeSay.TEXT // Proto default

	if (message.type === "ask") {
		finalAskEnum = askEnum ?? AurocodeAsk.FOLLOWUP // Use FOLLOWUP as default for ask messages
	} else if (message.type === "say") {
		finalSayEnum = sayEnum ?? AurocodeSay.TEXT // Use TEXT as default for say messages
	}

	const protoMessage: ProtoAurocodeMessage = {
		ts: message.ts,
		type: message.type === "ask" ? AurocodeMessageType.ASK : AurocodeMessageType.SAY,
		ask: finalAskEnum,
		say: finalSayEnum,
		text: message.text ?? "",
		reasoning: message.reasoning ?? "",
		images: message.images ?? [],
		files: message.files ?? [],
		partial: message.partial ?? false,
		// Convergent-replica fields (default 0 = unstamped, e.g. classic/legacy path).
		seq: message.seq ?? 0,
		epoch: message.epoch ?? 0,
		lastCheckpointHash: message.lastCheckpointHash ?? "",
		isCheckpointCheckedOut: message.isCheckpointCheckedOut ?? false,
		isOperationOutsideWorkspace: message.isOperationOutsideWorkspace ?? false,
		conversationHistoryIndex: message.conversationHistoryIndex ?? 0,
		conversationHistoryDeletedRange: message.conversationHistoryDeletedRange
			? {
					startIndex: message.conversationHistoryDeletedRange[0],
					endIndex: message.conversationHistoryDeletedRange[1],
				}
			: undefined,
		// Additional optional fields for specific ask/say types
		sayTool: undefined,
		sayBrowserAction: undefined,
		browserActionResult: undefined,
		askUseMcpServer: undefined,
		planModeResponse: undefined,
		askQuestion: undefined,
		askNewTask: undefined,
		apiReqInfo: undefined,
		modelInfo: message.modelInfo ?? undefined,
	}

	return protoMessage
}

/**
 * Convert proto AurocodeMessage to application AurocodeMessage
 */
export function convertProtoToAurocodeMessage(protoMessage: ProtoAurocodeMessage): AppAurocodeMessage {
	const message: AppAurocodeMessage = {
		ts: protoMessage.ts,
		type: protoMessage.type === AurocodeMessageType.ASK ? "ask" : "say",
	}

	// Convert ask enum to string
	if (protoMessage.type === AurocodeMessageType.ASK) {
		const ask = convertProtoEnumToAurocodeAsk(protoMessage.ask)
		if (ask !== undefined) {
			message.ask = ask
		}
	}

	// Convert say enum to string
	if (protoMessage.type === AurocodeMessageType.SAY) {
		const say = convertProtoEnumToAurocodeSay(protoMessage.say)
		if (say !== undefined) {
			message.say = say
		}
	}

	// Convert other fields - preserve empty strings as they may be intentional
	if (protoMessage.text !== "") {
		message.text = protoMessage.text
	}
	if (protoMessage.reasoning !== "") {
		message.reasoning = protoMessage.reasoning
	}
	if (protoMessage.images.length > 0) {
		message.images = protoMessage.images
	}
	if (protoMessage.files.length > 0) {
		message.files = protoMessage.files
	}
	if (protoMessage.partial) {
		message.partial = protoMessage.partial
	}
	if (protoMessage.lastCheckpointHash !== "") {
		message.lastCheckpointHash = protoMessage.lastCheckpointHash
	}
	if (protoMessage.isCheckpointCheckedOut) {
		message.isCheckpointCheckedOut = protoMessage.isCheckpointCheckedOut
	}
	if (protoMessage.isOperationOutsideWorkspace) {
		message.isOperationOutsideWorkspace = protoMessage.isOperationOutsideWorkspace
	}
	if (protoMessage.conversationHistoryIndex !== 0) {
		message.conversationHistoryIndex = protoMessage.conversationHistoryIndex
	}

	// Convert conversationHistoryDeletedRange from object to tuple
	if (protoMessage.conversationHistoryDeletedRange) {
		message.conversationHistoryDeletedRange = [
			protoMessage.conversationHistoryDeletedRange.startIndex,
			protoMessage.conversationHistoryDeletedRange.endIndex,
		]
	}

	// Convergent-replica fields. 0 means unstamped (classic/legacy path) — leave undefined so
	// the webview reducer treats such messages as always-applicable rather than epoch 0.
	if (protoMessage.seq && protoMessage.seq !== 0) {
		message.seq = protoMessage.seq
	}
	if (protoMessage.epoch && protoMessage.epoch !== 0) {
		message.epoch = protoMessage.epoch
	}

	return message
}
