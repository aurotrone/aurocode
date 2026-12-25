export enum NEW_USER_TYPE {
	AUROCODE_PASS = "aurocode-pass",
	FREE = "free",
	POWER = "power",
	LOCAL = "local",
	BYOK = "byok",
}

type UserTypeSelection = {
	title: string
	description: string
	type: NEW_USER_TYPE
	learnMoreUrl?: string
}

export const STEP_CONFIG = {
	0: {
		title: "How will you use Aurocode?",
		description: "Select an option below to get started.",
		buttons: [
			{ text: "Continue", action: "next", variant: "default" },
			{ text: "Login to Aurocode", action: "signin", variant: "secondary" },
		],
	},
	[NEW_USER_TYPE.AUROCODE_PASS]: {
		title: "Select a AurocodePass model",
		buttons: [
			{ text: "Create my Account", action: "signup", variant: "default" },
			{ text: "Back", action: "back", variant: "secondary" },
		],
	},
	[NEW_USER_TYPE.FREE]: {
		title: "Select a free model",
		buttons: [
			{ text: "Create my Account", action: "signup", variant: "default" },
			{ text: "Back", action: "back", variant: "secondary" },
		],
	},
	[NEW_USER_TYPE.POWER]: {
		title: "Select your model",
		buttons: [
			{ text: "Create my Account", action: "signup", variant: "default" },
			{ text: "Back", action: "back", variant: "secondary" },
		],
	},
	[NEW_USER_TYPE.LOCAL]: {
		title: "Run local model",
		buttons: [
			{ text: "Continue", action: "done", variant: "default" },
			{ text: "Back", action: "back", variant: "secondary" },
		],
	},
	[NEW_USER_TYPE.BYOK]: {
		title: "Configure your provider",
		buttons: [
			{ text: "Continue", action: "done", variant: "default" },
			{ text: "Back", action: "back", variant: "secondary" },
		],
	},
	2: {
		title: "Almost there!",
		description: "Complete account creation in your browser. Then come back here to finish up.",
		buttons: [{ text: "Back", action: "back", variant: "secondary" }],
	},
} as const

const AUROCODE_PASS_USER_TYPE_SELECTION: UserTypeSelection = {
	title: "AurocodePass",
	description: "Low cost subscription plan for best open weights model.",
	type: NEW_USER_TYPE.AUROCODE_PASS,
	learnMoreUrl: "https://docs.aurocode.bot/getting-started/aurocodepass",
}

const BASE_USER_TYPE_SELECTIONS: UserTypeSelection[] = [
	{ title: "Absolutely Free", description: "Get started at no cost", type: NEW_USER_TYPE.FREE },
	{ title: "Frontier Model", description: "Claude, GPT Codex, Gemini, etc.", type: NEW_USER_TYPE.POWER },
	{ title: "Run local model", description: "Free and private, with Ollama or LM Studio", type: NEW_USER_TYPE.LOCAL },
	{ title: "Bring my own API key", description: "Use Aurocode with your provider of choice", type: NEW_USER_TYPE.BYOK },
]

/** Free leads (and is the default); AurocodePass is inserted second when its models are available. */
export function getUserTypeSelections(hasAurocodePassModels: boolean): UserTypeSelection[] {
	if (!hasAurocodePassModels) {
		return BASE_USER_TYPE_SELECTIONS
	}
	const [free, ...rest] = BASE_USER_TYPE_SELECTIONS
	return [free, AUROCODE_PASS_USER_TYPE_SELECTION, ...rest]
}
