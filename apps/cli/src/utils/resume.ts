import type { AurocodeCore } from "@aurocode/core";
import type { MessageWithMetadata } from "@aurocode/shared";

export async function loadInteractiveResumeMessages(
	sessionManager: AurocodeCore,
	resumeSessionId?: string,
): Promise<MessageWithMetadata[] | undefined> {
	const target = resumeSessionId?.trim();
	if (!target) {
		return undefined;
	}
	return await sessionManager.readMessages(target);
}
