import * as vscode from "vscode"
import { ExtensionRegistryInfo } from "@/registry"
import { OpenAurocodeSidebarPanelRequest, OpenAurocodeSidebarPanelResponse } from "@/shared/proto/index.host"

export async function openAurocodeSidebarPanel(_: OpenAurocodeSidebarPanelRequest): Promise<OpenAurocodeSidebarPanelResponse> {
	await vscode.commands.executeCommand(`${ExtensionRegistryInfo.views.Sidebar}.focus`)
	return {}
}
