import { Empty, StringRequest } from "@shared/proto/aurocode/common"
import * as vscode from "vscode"

const AUROCODE_OUTPUT_CHANNEL = vscode.window.createOutputChannel("Aurocode")

// Appends a log message to all Aurocode output channels.
export async function debugLog(request: StringRequest): Promise<Empty> {
	AUROCODE_OUTPUT_CHANNEL.appendLine(request.value)
	return Empty.create({})
}

// Register the Aurocode output channel within the VSCode extension context.
export function registerAurocodeOutputChannel(context: vscode.ExtensionContext): vscode.OutputChannel {
	context.subscriptions.push(AUROCODE_OUTPUT_CHANNEL)
	return AUROCODE_OUTPUT_CHANNEL
}
