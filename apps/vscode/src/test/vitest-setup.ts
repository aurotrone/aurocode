// Under vitest, `@aurocode/core` is aliased to src/test/aurocode-core-vitest-stub.ts
// (see vitest.config.ts), which holds models.json state in memory and exposes
// the stub-only `resetModelsFileState` — hence the cast below.
import * as AurocodeCore from "@aurocode/core"
import { resetRegistry } from "@aurocode/llms"
import { beforeEach } from "vitest"

const { resetModelsFileState } = AurocodeCore as typeof AurocodeCore & { resetModelsFileState(): void }

beforeEach(() => {
	resetModelsFileState()
	// The stub's syncStoredProviderRegistration mutates the real shared
	// @aurocode/llms registry; reset it so registrations never leak across tests.
	resetRegistry()
})
