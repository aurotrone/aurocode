import { CheckpointRestoreRequest } from "@shared/proto/aurocode/checkpoints"
import { Empty } from "@shared/proto/aurocode/common"
import { AurocodeCheckpointRestore } from "../../../shared/WebviewMessage"
import { Controller } from ".."

export async function checkpointRestore(controller: Controller, request: CheckpointRestoreRequest): Promise<Empty> {
	const sdkRestoreCheckpoint = (
		controller as Controller & {
			restoreCheckpoint?: (input: { checkpointRunCount: number; restoreType: AurocodeCheckpointRestore }) => Promise<void>
		}
	).restoreCheckpoint
	if (sdkRestoreCheckpoint) {
		if (request.number) {
			await sdkRestoreCheckpoint.call(controller, {
				checkpointRunCount: Number(request.number),
				restoreType: request.restoreType as AurocodeCheckpointRestore,
			})
		}
		return Empty.create({})
	}

	return Empty.create({})
}
