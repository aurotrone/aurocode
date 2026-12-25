import { describe, expect, it } from "bun:test";
import { nightlifyPackageJson } from "./nightlify.mjs";

const fixture = {
	name: "claude-dev",
	displayName: "Aurocode",
	publisher: "saoudrizwan",
	version: "4.0.0",
	main: "./dist/extension.js",
	contributes: {
		viewsContainers: {
			activitybar: [
				{
					id: "claude-dev-ActivityBar",
					title: "Aurocode",
					icon: "assets/icon.svg",
				},
			],
		},
		views: {
			"claude-dev-ActivityBar": [
				{ type: "webview", id: "claude-dev.SidebarProvider" },
			],
		},
		commands: [{ command: "aurocode.plusButtonClicked", title: "New Task" }],
		keybindings: [{ command: "aurocode.addToChat", key: "ctrl+'" }],
		menus: {
			"view/title": [
				{
					command: "aurocode.plusButtonClicked",
					when: "view == claude-dev.SidebarProvider",
				},
				// Mid-string references are NOT rewritten — a known limitation
				// shared with the standalone nightly's publish-nightly.mjs.
				{ command: "aurocode.addToChat", when: "config.aurocode.enableExtras" },
			],
		},
		configuration: {
			title: "Aurocode",
			properties: { "aurocode.enableExtras": { type: "boolean" } },
		},
	},
};

describe("nightlifyPackageJson", () => {
	const pkg = JSON.parse(
		nightlifyPackageJson(JSON.stringify(fixture, null, "\t"), "4.0.1752600000"),
	);

	it("sets the nightly identity and the supplied version", () => {
		expect(pkg.name).toBe("aurocode-nightly");
		expect(pkg.displayName).toBe("Aurocode (Nightly)");
		expect(pkg.version).toBe("4.0.1752600000");
		expect(pkg.publisher).toBe("saoudrizwan");
	});

	it("rewrites claude-dev IDs and the aurocode.* namespace", () => {
		expect(pkg.contributes.viewsContainers.activitybar[0].id).toBe(
			"aurocode-nightly-ActivityBar",
		);
		expect(pkg.contributes.viewsContainers.activitybar[0].title).toBe(
			"Aurocode (Nightly)",
		);
		expect(Object.keys(pkg.contributes.views)).toEqual([
			"aurocode-nightly-ActivityBar",
		]);
		expect(pkg.contributes.views["aurocode-nightly-ActivityBar"][0].id).toBe(
			"aurocode-nightly.SidebarProvider",
		);
		expect(pkg.contributes.commands[0].command).toBe(
			"aurocode-nightly.plusButtonClicked",
		);
		expect(pkg.contributes.keybindings[0].command).toBe(
			"aurocode-nightly.addToChat",
		);
		expect(Object.keys(pkg.contributes.configuration.properties)).toEqual([
			"aurocode-nightly.enableExtras",
		]);
	});

	it("rewrites when-clauses that start with a rewritten ID, but not mid-string references", () => {
		const [gated, midString] = pkg.contributes.menus["view/title"];
		expect(gated.when).toBe("view == aurocode-nightly.SidebarProvider");
		// Documented limitation: `config.aurocode.` does not match the `"aurocode.`
		// pattern, so it survives unrewritten (matches publish-nightly.mjs).
		expect(midString.when).toBe("config.aurocode.enableExtras");
	});

	it("requires a version", () => {
		expect(() => nightlifyPackageJson("{}", undefined)).toThrow(/version/);
	});
});
