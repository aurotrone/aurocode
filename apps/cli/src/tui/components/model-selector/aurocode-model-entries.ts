import type {
	AurocodeRecommendedModel,
	AurocodeRecommendedModelsData,
} from "@aurocode/core";

export type AurocodeModelPickerTier = "recommended" | "subscribed" | "free";

export interface AurocodeModelPickerItem {
	kind: "model";
	model: AurocodeRecommendedModel;
	tier: AurocodeModelPickerTier;
}

export interface AurocodeModelPickerBrowse {
	kind: "browse";
}

export type AurocodeModelPickerEntry =
	| AurocodeModelPickerItem
	| AurocodeModelPickerBrowse;

export const AUROCODE_MODEL_PICKER_TIER_LABELS: Record<
	AurocodeModelPickerTier,
	string
> = {
	recommended: "Recommended",
	subscribed: "Subscribed",
	free: "Free",
};

// Featured entries for the sectioned picker, keyed by provider: aurocode gets
// Recommended/Free with a browse-all escape into the full catalog; aurocode-pass
// gets Subscribed/Free (see buildAurocodePassModelEntries for why no browse-all).
export function buildFeaturedModelEntries(
	providerId: string,
	data: AurocodeRecommendedModelsData,
): AurocodeModelPickerEntry[] {
	return providerId === "aurocode-pass"
		? buildAurocodePassModelEntries(data)
		: buildAurocodeModelEntries(data);
}

function buildAurocodeModelEntries(
	data: AurocodeRecommendedModelsData,
): AurocodeModelPickerEntry[] {
	const entries: AurocodeModelPickerEntry[] = [];
	for (const m of data.recommended) {
		entries.push({ kind: "model", model: m, tier: "recommended" });
	}
	for (const m of data.free) {
		entries.push({ kind: "model", model: m, tier: "free" });
	}
	entries.push({ kind: "browse" });
	return entries;
}

// Shown under the Free section header when picking a model for AurocodePass
export const AUROCODE_PASS_FREE_SECTION_DESCRIPTION =
	"Try with limited usage, separate from AurocodePass quota.";

// AurocodePass shows the subscription's models plus the Aurocode free models — both
// providers hit the same Aurocode API, so free models are selectable in place
// (they ride usage billing at $0 instead of the subscription quota).
// No "browse all" entry when the aurocodePass bucket is populated: unlike aurocode,
// the AurocodePass catalog contains exactly these two buckets, so the sections
// already list every selectable model. An empty aurocodePass bucket means the
// fetch fell back to the bundled list (which has no pass models) — without an
// escape into the full catalog a subscriber could only pick free models, so
// browse-all comes back in that degraded mode.
function buildAurocodePassModelEntries(
	data: AurocodeRecommendedModelsData,
): AurocodeModelPickerEntry[] {
	const entries: AurocodeModelPickerEntry[] = [];
	for (const m of data.aurocodePass) {
		entries.push({ kind: "model", model: m, tier: "subscribed" });
	}
	for (const m of data.free) {
		entries.push({ kind: "model", model: m, tier: "free" });
	}
	if (data.aurocodePass.length === 0) {
		entries.push({ kind: "browse" });
	}
	return entries;
}

// The quota explainer only makes sense in the AurocodePass picker, which is the
// only picker that has a "subscribed" section
export function freeTierDescriptionFor(
	entries: AurocodeModelPickerEntry[],
): string | undefined {
	const isAurocodePassPicker = entries.some(
		(entry) => entry.kind === "model" && entry.tier === "subscribed",
	);
	return isAurocodePassPicker ? AUROCODE_PASS_FREE_SECTION_DESCRIPTION : undefined;
}
