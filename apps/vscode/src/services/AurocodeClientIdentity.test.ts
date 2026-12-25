import { beforeEach, describe, expect, it, vi } from "vitest"

const identityMocks = vi.hoisted(() => ({
	setAurocodeClientIdentity: vi.fn(),
}))

const hostState = vi.hoisted(() => ({
	hostVersion: {} as {
		platform?: string
		version?: string
		aurocodeType?: string
		aurocodeVersion?: string
	},
	hostVersionError: undefined as Error | undefined,
}))

vi.mock("@aurocode/shared", () => ({
	setAurocodeClientIdentity: identityMocks.setAurocodeClientIdentity,
}))

vi.mock("@/hosts/host-provider", () => ({
	HostProvider: {
		env: {
			getHostVersion: vi.fn(async () => {
				if (hostState.hostVersionError) {
					throw hostState.hostVersionError
				}
				return hostState.hostVersion
			}),
		},
	},
}))

vi.mock("@/shared/services/Logger", () => ({
	Logger: { log: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

vi.mock("@/registry", () => ({
	ExtensionRegistryInfo: { version: "9.9.9" },
}))

import { registerAurocodeClientIdentity } from "./AurocodeClientIdentity"

describe("registerAurocodeClientIdentity", () => {
	beforeEach(() => {
		identityMocks.setAurocodeClientIdentity.mockClear()
		hostState.hostVersionError = undefined
		hostState.hostVersion = {
			platform: "Visual Studio Code",
			version: "1.103.0",
			aurocodeType: "VSCode Extension",
			aurocodeVersion: "3.40.0",
		}
	})

	it("publishes the host-reported client identity", async () => {
		await registerAurocodeClientIdentity()

		expect(identityMocks.setAurocodeClientIdentity).toHaveBeenCalledWith({
			name: "VSCode Extension",
			version: "3.40.0",
			platform: "Visual Studio Code",
			platformVersion: "1.103.0",
		})
	})

	it("falls back to the extension's own identity when the host bridge fails", async () => {
		hostState.hostVersionError = new Error("host bridge unavailable")

		await registerAurocodeClientIdentity()

		expect(identityMocks.setAurocodeClientIdentity).toHaveBeenCalledWith({
			name: "VSCode Extension",
			version: "9.9.9",
		})
	})
})
