import { describe, it } from "bun:test"
import { expect } from "chai"
import fs from "fs/promises"
import os from "os"
import path from "path"
import type { Controller } from "@/core/controller"
import { refreshAurocodeRulesToggles } from "../aurocode-rules"

/**
 * Minimal Controller stub: refreshAurocodeRulesToggles only touches the
 * stateManager toggle accessors.
 */
function makeControllerStub(initial: {
	globalAurocodeRulesToggles?: Record<string, boolean>
	localAurocodeRulesToggles?: Record<string, boolean>
}) {
	const globalState = new Map<string, unknown>([["globalAurocodeRulesToggles", initial.globalAurocodeRulesToggles ?? {}]])
	const workspaceState = new Map<string, unknown>([["localAurocodeRulesToggles", initial.localAurocodeRulesToggles ?? {}]])
	const controller = {
		stateManager: {
			getGlobalSettingsKey: (key: string) => globalState.get(key) ?? {},
			getGlobalStateKey: (key: string) => globalState.get(key),
			getWorkspaceStateKey: (key: string) => workspaceState.get(key) ?? {},
			setGlobalState: (key: string, value: unknown) => globalState.set(key, value),
			setWorkspaceState: (key: string, value: unknown) => workspaceState.set(key, value),
		},
	}
	return controller as unknown as Controller
}

describe("refreshAurocodeRulesToggles workspace layouts", () => {
	it("discovers rules in both .aurocoderules and .aurocode/rules", async () => {
		const workspace = await fs.mkdtemp(path.join(os.tmpdir(), "aurocode-rules-layouts-"))
		try {
			const legacyDir = path.join(workspace, ".aurocoderules")
			const aurocodeRulesDir = path.join(workspace, ".aurocode", "rules")
			await fs.mkdir(legacyDir, { recursive: true })
			await fs.mkdir(aurocodeRulesDir, { recursive: true })
			await fs.writeFile(path.join(legacyDir, "legacy-rule.md"), "Legacy layout rule")
			await fs.writeFile(path.join(aurocodeRulesDir, "new-rule.md"), "New layout rule")

			const controller = makeControllerStub({})
			const { localToggles } = await refreshAurocodeRulesToggles(controller, workspace)

			expect(localToggles).to.have.property(path.join(legacyDir, "legacy-rule.md"), true)
			expect(localToggles).to.have.property(path.join(aurocodeRulesDir, "new-rule.md"), true)
		} finally {
			await fs.rm(workspace, { recursive: true, force: true })
		}
	})

	it("discovers .aurocode/rules rules when no .aurocoderules directory exists", async () => {
		const workspace = await fs.mkdtemp(path.join(os.tmpdir(), "aurocode-rules-newonly-"))
		try {
			const aurocodeRulesDir = path.join(workspace, ".aurocode", "rules")
			await fs.mkdir(aurocodeRulesDir, { recursive: true })
			await fs.writeFile(path.join(aurocodeRulesDir, "only-rule.md"), "Only .aurocode/rules layout")

			const controller = makeControllerStub({})
			const { localToggles } = await refreshAurocodeRulesToggles(controller, workspace)

			expect(localToggles).to.deep.equal({
				[path.join(aurocodeRulesDir, "only-rule.md")]: true,
			})
		} finally {
			await fs.rm(workspace, { recursive: true, force: true })
		}
	})

	it("preserves disabled toggles per layout and prunes deleted files", async () => {
		const workspace = await fs.mkdtemp(path.join(os.tmpdir(), "aurocode-rules-toggles-"))
		try {
			const legacyDir = path.join(workspace, ".aurocoderules")
			const aurocodeRulesDir = path.join(workspace, ".aurocode", "rules")
			await fs.mkdir(legacyDir, { recursive: true })
			await fs.mkdir(aurocodeRulesDir, { recursive: true })
			const legacyRule = path.join(legacyDir, "a.md")
			const newRule = path.join(aurocodeRulesDir, "b.md")
			// Disabled rules carry `disabled: true`, which is what the SDK loader
			// and the panel read.
			await fs.writeFile(legacyRule, "---\ndisabled: true\n---\nA")
			await fs.writeFile(newRule, "---\ndisabled: true\n---\nB")

			const controller = makeControllerStub({
				localAurocodeRulesToggles: {
					[legacyRule]: false,
					[newRule]: false,
					[path.join(aurocodeRulesDir, "deleted.md")]: true,
				},
			})
			const { localToggles } = await refreshAurocodeRulesToggles(controller, workspace)

			expect(localToggles).to.deep.equal({
				[legacyRule]: false,
				[newRule]: false,
			})
		} finally {
			await fs.rm(workspace, { recursive: true, force: true })
		}
	})

	it("still excludes .aurocoderules workflows/hooks/skills sub-directories", async () => {
		const workspace = await fs.mkdtemp(path.join(os.tmpdir(), "aurocode-rules-excl-"))
		try {
			const legacyDir = path.join(workspace, ".aurocoderules")
			await fs.mkdir(path.join(legacyDir, "workflows"), { recursive: true })
			await fs.mkdir(path.join(legacyDir, "hooks"), { recursive: true })
			await fs.writeFile(path.join(legacyDir, "rule.md"), "Rule")
			await fs.writeFile(path.join(legacyDir, "workflows", "flow.md"), "Workflow")
			await fs.writeFile(path.join(legacyDir, "hooks", "hook.sh"), "#!/bin/sh")

			const controller = makeControllerStub({})
			const { localToggles } = await refreshAurocodeRulesToggles(controller, workspace)

			expect(localToggles).to.deep.equal({
				[path.join(legacyDir, "rule.md")]: true,
			})
		} finally {
			await fs.rm(workspace, { recursive: true, force: true })
		}
	})
})
