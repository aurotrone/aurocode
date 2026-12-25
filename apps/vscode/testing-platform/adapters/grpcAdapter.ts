import { AccountServiceClient } from "@aurocode-grpc/account"
import { BrowserServiceClient } from "@aurocode-grpc/browser"
import { CheckpointsServiceClient } from "@aurocode-grpc/checkpoints"
import { CommandsServiceClient } from "@aurocode-grpc/commands"
import { FileServiceClient } from "@aurocode-grpc/file"
import { McpServiceClient } from "@aurocode-grpc/mcp"
import { ModelsServiceClient } from "@aurocode-grpc/models"
import { SlashServiceClient } from "@aurocode-grpc/slash"
import { StateServiceClient } from "@aurocode-grpc/state"
import { TaskServiceClient } from "@aurocode-grpc/task"
import { UiServiceClient } from "@aurocode-grpc/ui"
import { WebServiceClient } from "@aurocode-grpc/web"
import { credentials } from "@grpc/grpc-js"
import { promisify } from "util"

const serviceRegistry = {
	"aurocode.AccountService": AccountServiceClient,
	"aurocode.BrowserService": BrowserServiceClient,
	"aurocode.CheckpointsService": CheckpointsServiceClient,
	"aurocode.CommandsService": CommandsServiceClient,
	"aurocode.FileService": FileServiceClient,
	"aurocode.McpService": McpServiceClient,
	"aurocode.ModelsService": ModelsServiceClient,
	"aurocode.SlashService": SlashServiceClient,
	"aurocode.StateService": StateServiceClient,
	"aurocode.TaskService": TaskServiceClient,
	"aurocode.UiService": UiServiceClient,
	"aurocode.WebService": WebServiceClient,
} as const

export type ServiceClients = {
	-readonly [K in keyof typeof serviceRegistry]: InstanceType<(typeof serviceRegistry)[K]>
}

export class GrpcAdapter {
	private clients: Partial<ServiceClients> = {}

	constructor(address: string) {
		for (const [name, Client] of Object.entries(serviceRegistry)) {
			this.clients[name as keyof ServiceClients] = new (Client as any)(address, credentials.createInsecure())
		}
	}

	async call(service: keyof ServiceClients, method: string, request: any): Promise<any> {
		const client = this.clients[service]
		if (!client) {
			throw new Error(`No gRPC client registered for service: ${String(service)}`)
		}

		const fn = (client as any)[method]
		if (typeof fn !== "function") {
			throw new Error(`Method ${method} not found on service ${String(service)}`)
		}

		try {
			const fnAsync = promisify(fn).bind(client)
			const response = await fnAsync(request.message)
			return response?.toObject ? response.toObject() : response
		} catch (error) {
			console.error(`[GrpcAdapter] ${service}.${method} failed:`, error)
			throw error
		}
	}

	close(): void {
		for (const client of Object.values(this.clients)) {
			if (client && typeof (client as any).close === "function") {
				;(client as any).close()
			}
		}
	}
}
