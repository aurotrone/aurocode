import { describe, expect, it } from "vitest";
import {
	assertAurocodeProviderAvailable,
	AurocodeProviderRemovedError,
} from "./aurocode-provider-stage";

describe("assertAurocodeProviderAvailable", () => {
	it.each(["aurocode", "aurocode-pass"])("blocks %s only when removed", (id) => {
		for (const stage of ["paused", "warning"] as const) {
			expect(() => assertAurocodeProviderAvailable({ stage }, id)).not.toThrow();
		}
		expect(() => assertAurocodeProviderAvailable(undefined, id)).not.toThrow();
		expect(() =>
			assertAurocodeProviderAvailable({ stage: "removed" }, id),
		).toThrow(AurocodeProviderRemovedError);
	});

	it.each(["anthropic", "openrouter", undefined])("allows %s", (id) => {
		expect(() =>
			assertAurocodeProviderAvailable({ stage: "removed" }, id),
		).not.toThrow();
	});
});
