import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	listLocalProviders: vi.fn(async () => ({
		providers: [{ id: "aurocode" }, { id: "aurocode-pass" }, { id: "anthropic" }],
		settingsPath: "",
	})),
	stage: undefined as string | undefined,
}));

vi.mock("./feature-flags", () => ({
	AUROCODE_PROVIDER_STAGE_FLAG: "cli-aurocode-provider-stage",
	getCliFeatureFlagsService: () => ({
		getCacheSnapshot: () => ({
			flagsPayload: {
				featureFlags: { "cli-aurocode-provider-stage": mocks.stage },
			},
		}),
	}),
}));

vi.mock("@aurocode/core", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@aurocode/core")>();
	return {
		...actual,
		listLocalProviders: mocks.listLocalProviders,
	};
});

describe("listLocalProviders", () => {
	it("enables AurocodePass when listing the SDK provider list", async () => {
		const { listLocalProviders } = await import("./provider-catalog");
		const manager = {} as never;

		await listLocalProviders(manager);

		expect(mocks.listLocalProviders).toHaveBeenCalledWith(manager, {
			isAurocodePassEnabled: true,
		});
	});

	it("hides Aurocode providers only once they are removed", async () => {
		const { listLocalProviders } = await import("./provider-catalog");
		const ids = async () =>
			(await listLocalProviders({} as never)).providers.map((p) => p.id);

		mocks.stage = "warning";
		expect(await ids()).toEqual(["aurocode", "aurocode-pass", "anthropic"]);
		mocks.stage = "removed";
		expect(await ids()).toEqual(["anthropic"]);
	});
});
