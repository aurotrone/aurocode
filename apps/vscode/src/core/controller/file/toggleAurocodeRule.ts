import {
	type RuleFrontmatterWriteResult,
	resolveRuleWriteRoots,
	setRuleDisabledInFrontmatter,
} from "@core/context/instructions/user-instructions/aurocode-rules"
import { getWorkspaceBasename } from "@core/workspace"
import type { ToggleAurocodeRuleRequest } from "@shared/proto/aurocode/file"
import { RuleScope, ToggleAurocodeRules } from "@shared/proto/aurocode/file"
import { telemetryService } from "@/services/telemetry"
import { Logger } from "@/shared/services/Logger"
import type { Controller } from "../index"

/**
 * Toggles a Aurocode rule (enable or disable)
 * @param controller The controller instance
 * @param request The toggle request
 * @returns The updated Aurocode rule toggles
 */
export async function toggleAurocodeRule(controller: Controller, request: ToggleAurocodeRuleRequest): Promise<ToggleAurocodeRules> {
	const { scope, rulePath, enabled } = request

	if (!rulePath || typeof enabled !== "boolean" || scope === undefined) {
		Logger.error("toggleAurocodeRule: Missing or invalid parameters", {
			rulePath,
			scope,
			enabled: typeof enabled === "boolean" ? enabled : `Invalid: ${typeof enabled}`,
		})
		throw new Error("Missing or invalid parameters for toggleAurocodeRule")
	}

	// Handle the three different scopes
	switch (scope) {
		case RuleScope.GLOBAL: {
			const toggles = controller.stateManager.getGlobalSettingsKey("globalAurocodeRulesToggles")
			toggles[rulePath] = enabled
			controller.stateManager.setGlobalState("globalAurocodeRulesToggles", toggles)
			break
		}
		case RuleScope.LOCAL: {
			const toggles = controller.stateManager.getWorkspaceStateKey("localAurocodeRulesToggles")
			toggles[rulePath] = enabled
			controller.stateManager.setWorkspaceState("localAurocodeRulesToggles", toggles)
			break
		}
		case RuleScope.REMOTE: {
			const toggles = controller.stateManager.getGlobalStateKey("remoteRulesToggles")
			toggles[rulePath] = enabled
			controller.stateManager.setGlobalState("remoteRulesToggles", toggles)
			break
		}
		default:
			throw new Error(`Invalid scope: ${scope}`)
	}

	// The SDK rule loader reads the document's `disabled` frontmatter flag, not
	// the extension's toggle state, so file-backed global and workspace rules
	// are written as well. The write is confined to rule documents directly
	// inside the scope's rule roots; anything else keeps only the state toggle.
	// If a rule file cannot be written, the state toggle is reverted so the
	// panel keeps showing what the SDK will actually load.
	if (scope !== RuleScope.REMOTE) {
		let result: RuleFrontmatterWriteResult = "failed"
		try {
			const allowedRoots = await resolveRuleWriteRoots(scope === RuleScope.GLOBAL ? "global" : "local")
			result = await setRuleDisabledInFrontmatter(rulePath, enabled, allowedRoots)
		} catch (error) {
			Logger.warn(`toggleAurocodeRule: could not persist frontmatter for ${rulePath}`, error)
		}
		if (result === "failed") {
			Logger.warn(`toggleAurocodeRule: reverting toggle for ${rulePath}; the rule file could not be updated`)
			if (scope === RuleScope.GLOBAL) {
				const toggles = controller.stateManager.getGlobalSettingsKey("globalAurocodeRulesToggles")
				toggles[rulePath] = !enabled
				controller.stateManager.setGlobalState("globalAurocodeRulesToggles", toggles)
			} else {
				const toggles = controller.stateManager.getWorkspaceStateKey("localAurocodeRulesToggles")
				toggles[rulePath] = !enabled
				controller.stateManager.setWorkspaceState("localAurocodeRulesToggles", toggles)
			}
		}
	}

	// Track rule toggle telemetry with current task context
	if (controller.task?.ulid) {
		// Extract just the filename for privacy (no full paths)
		const ruleFileName = getWorkspaceBasename(rulePath, "Controller.toggleAurocodeRule")
		const isGlobal = scope === RuleScope.GLOBAL
		telemetryService.captureAurocodeRuleToggled(controller.task.ulid, ruleFileName, enabled, isGlobal)
	}

	// Get the current state to return in the response
	const globalToggles = controller.stateManager.getGlobalSettingsKey("globalAurocodeRulesToggles")
	const localToggles = controller.stateManager.getWorkspaceStateKey("localAurocodeRulesToggles")
	const remoteToggles = controller.stateManager.getGlobalStateKey("remoteRulesToggles")

	return ToggleAurocodeRules.create({
		globalAurocodeRulesToggles: { toggles: globalToggles },
		localAurocodeRulesToggles: { toggles: localToggles },
		remoteRulesToggles: { toggles: remoteToggles },
	})
}
