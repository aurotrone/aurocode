import { Empty, type EmptyRequest } from "@shared/proto/aurocode/common"
import type { Controller } from "../index"

/** Re-checks the account's AurocodePass plan; the coordinator re-posts state when the answer changes. */
export async function refreshAurocodePassSubscription(controller: Controller, _request: EmptyRequest): Promise<Empty> {
	await controller.refreshAurocodePassSubscription()
	return Empty.create()
}
