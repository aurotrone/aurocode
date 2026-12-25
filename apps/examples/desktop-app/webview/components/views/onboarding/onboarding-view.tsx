"use client";

import { AgentWelcomeHero, Button, IconButton } from "@aurocode/ui";
import {
	ArrowLeft,
	Check,
	CheckCircle2,
	ChevronDown,
	ExternalLink,
	Import,
	KeyRound,
	Laptop,
	Loader2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AurocodeLogo } from "@/components/aurocode-logo";
import { ImportSessionsDialog } from "@/components/import-sessions-dialog";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { GitHubConnectStep } from "@/components/views/onboarding/onboarding-github-step";
import { useAccount } from "@/contexts/account-context";
import { OAUTH_MANAGED_PROVIDERS } from "@/hooks/chat-session/constants";
import { useAurocodeSignIn } from "@/hooks/use-aurocode-sign-in";
import { isFeatureEnabled, useFeatureFlags } from "@/hooks/use-feature-flags";
import { useOAuthUserCode } from "@/hooks/use-oauth-user-code";
import { isAurocodeAccountNotAuthenticatedResult } from "@/lib/aurocode-account-state";
import { desktopClient, openExternalUrl } from "@/lib/desktop-client";
import {
	readModelSelectionStorageFromWindow,
	writeModelSelectionStorageToWindow,
} from "@/lib/model-selection";
import {
	AUROCODE_DASHBOARD_URL,
	getProviderApiKeyUrl,
} from "@/lib/provider-key-urls";
import {
	fetchProviderCatalog,
	invalidateProviderCatalogCache,
} from "@/lib/provider-model-catalog";
import type { Provider } from "@/lib/provider-schema";
import {
	type ListImportableSessionsResponse,
	SESSION_IMPORT_TOOL_LABELS,
	SESSION_IMPORT_TOOL_ORDER,
	type SessionImportTool,
} from "@/lib/session-import";
import { cn } from "@/lib/utils";

const CREATE_ACCOUNT_URL = "https://app.aurocode.bot";
const AUROCODE_PASS_SUBSCRIBE_URL =
	"https://app.aurocode.bot/onboarding/individual-plan";

const AUROCODE_SIGN_IN_BENEFITS = [
	"Regular free model promotions",
	"Subscribe to AurocodePass for generous usage across the best open weights models like DeepSeek, Kimi, and GLM",
	"No API key needed",
];

type AurocodeRecommendedModelsResponse = {
	free?: { id: string; name?: string; description?: string }[];
};

export const GITHUB_ONBOARDING_FEATURE_FLAG = "code-onboarding-github";

export type OnboardingStep =
	| "welcome"
	| "connect"
	| "github"
	| "import"
	| "done";

type OnboardingConnection =
	| { kind: "aurocode" }
	| { kind: "provider"; providerName: string };

type SetupMethod = "aurocode" | "local" | "api-key";

/**
 * Providers surfaced first in the bring-your-own-key picker. Everything else
 * from the catalog follows alphabetically.
 */
const PREFERRED_PROVIDER_ORDER = [
	"anthropic",
	"openai-native",
	"openrouter",
	"gemini",
	"xai",
	"groq",
	"mistral",
	"deepseek",
	"ollama",
];

/**
 * True when entering an API key is all the provider needs: it declares an
 * API-key config field and nothing beyond key/base-URL. Providers with
 * structured setup (Vertex `gcp.*`, Bedrock `aws.*`) or no API-key field at
 * all (Claude Code) would "connect" here without working, so they stay in
 * Settings where the full form lives. Missing metadata means the catalog
 * fell back to a plain API-key field.
 */
function isApiKeyOnlyProvider(provider: Provider): boolean {
	const fields = provider.configFields;
	if (!fields) {
		return true;
	}
	return (
		fields.some((field) => field.path === "apiKey") &&
		fields.every((field) => field.path === "apiKey" || field.path === "baseUrl")
	);
}

/**
 * Orders the provider catalog for the API-key setup step: OAuth-managed
 * providers (Aurocode itself, AurocodePass, ChatGPT, OCA) are excluded because they
 * have dedicated sign-in paths, providers needing more than an API key are
 * excluded because this form only collects one, popular API-key providers
 * come first, and the rest follow alphabetically.
 */
export function sortProvidersForApiKeySetup(providers: Provider[]): Provider[] {
	const rank = (id: string) => {
		const index = PREFERRED_PROVIDER_ORDER.indexOf(id);
		return index === -1 ? PREFERRED_PROVIDER_ORDER.length : index;
	};
	return providers
		.filter(
			(provider) =>
				!OAUTH_MANAGED_PROVIDERS.has(provider.id) &&
				isApiKeyOnlyProvider(provider),
		)
		.sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));
}

/**
 * Remembers the connected provider (and its default model when known) so the
 * chat composer opens pointed at what the user just set up.
 */
function rememberProviderSelection(provider: {
	id: string;
	defaultModelId?: string;
}): void {
	const selection = readModelSelectionStorageFromWindow();
	writeModelSelectionStorageToWindow({
		lastProvider: provider.id,
		lastModelByProvider: provider.defaultModelId
			? {
					...selection.lastModelByProvider,
					[provider.id]: provider.defaultModelId,
				}
			: selection.lastModelByProvider,
	});
}

function OnboardingContent({
	children,
	surface = "plain",
}: {
	children: React.ReactNode;
	surface?: "panel" | "plain" | "transparent";
}) {
	return (
		<div
			className={cn(
				"relative z-10 w-full max-w-148 rounded-2xl p-8 pb-6 max-[720px]:p-5",
				surface === "panel" && "border border-border bg-background",
				surface === "plain" && "bg-background",
				surface === "transparent" && "bg-transparent",
			)}
			data-onboarding-content={surface}
		>
			{children}
		</div>
	);
}

function SetupOptionCard({
	children,
	id,
	onSelect,
	selectLabel,
	selected,
}: {
	children: React.ReactNode;
	id: SetupMethod;
	onSelect: () => void;
	selectLabel: string;
	selected: boolean;
}) {
	const contentRef = useRef<HTMLDivElement>(null);
	const wasSelectedRef = useRef(selected);

	useEffect(() => {
		if (selected && !wasSelectedRef.current) {
			contentRef.current
				?.querySelector<HTMLElement>(
					'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
				)
				?.focus();
		}
		wasSelectedRef.current = selected;
	}, [selected]);

	return (
		<div
			className={cn(
				"relative rounded-xl border p-6 pb-8",
				selected
					? "border-primary/20 bg-primary/4 ring-1 ring-primary/20 ring-inset hover:bg-primary/8"
					: "border-border/70 hover:bg-surface-hover-lighter/60",
			)}
			data-onboarding-option={id}
			data-selected={selected}
		>
			{!selected ? (
				<button
					aria-label={selectLabel}
					className="absolute inset-0 z-10 cursor-pointer rounded-xl bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed"
					onClick={onSelect}
					type="button"
				/>
			) : null}
			<div
				data-onboarding-option-content
				inert={!selected ? true : undefined}
				ref={contentRef}
			>
				{children}
			</div>
		</div>
	);
}

function SetupOptionHeader({
	accessory,
	description,
	icon,
	title,
}: {
	accessory?: React.ReactNode;
	description?: React.ReactNode;
	icon: React.ReactNode;
	title: string;
}) {
	return (
		<div className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-4 text-left max-[720px]:gap-x-3 max-[720px]:gap-y-3">
			<span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground/4 text-muted-foreground max-[720px]:mt-0">
				{icon}
			</span>
			<div className="min-w-0 mt-1 max-[720px]:col-span-3 max-[720px]:col-start-1 max-[720px]:row-start-2 max-[720px]:mt-0">
				<h4 className="text-lg font-semibold text-foreground">{title}</h4>
				{description ? (
					<div className="mt-2 text-sm text-muted-foreground">
						{description}
					</div>
				) : null}
			</div>
			{accessory ? (
				<div className="mt-1 max-[720px]:col-start-3 max-[720px]:row-start-1 max-[720px]:mt-0">
					{accessory}
				</div>
			) : null}
		</div>
	);
}

function ExpandablePanel({
	children,
	className,
	expanded,
	...props
}: React.HTMLAttributes<HTMLDivElement> & {
	expanded: boolean;
}) {
	return (
		<div
			{...props}
			aria-hidden={!expanded}
			className={cn(
				"grid transition-[grid-template-rows,opacity] duration-120 ease-in-out motion-reduce:transition-none",
				expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
				className,
			)}
			data-expanded={expanded}
			inert={!expanded ? true : undefined}
		>
			<div className="min-h-0 overflow-hidden">{children}</div>
		</div>
	);
}

function getErrorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

function WelcomeStep({ onContinue }: { onContinue: () => void }) {
	return (
		<OnboardingContent surface="transparent">
			<div className="flex flex-col items-center py-4 text-center">
				<div className="w-full">
					<AgentWelcomeHero variant="bot-only" />
				</div>
				<h1 className="mt-5 text-4xl font-semibold text-foreground">Aurocode</h1>
				<p className="mt-2 text-lg text-foreground">Build software your way</p>
				<p className="mt-6 text-md text-muted-foreground">
					Aurocode is an AI coding agent. It reads your code, edits files, runs
					commands, and works through tasks with you — in any project on your
					machine.
				</p>
				<Button
					className="mt-8 w-full max-w-64"
					onClick={onContinue}
					size="lg"
					tone="accent"
					type="button"
					variant="fill"
				>
					Get started
				</Button>
				<p className="mt-8 text-xs text-muted-foreground">
					Takes less than a minute. Everything can be changed later in Settings.
				</p>
			</div>
		</OnboardingContent>
	);
}

function ConnectStep({
	onBack,
	onConnected,
	onOpenLocalModels,
	onSkip,
}: {
	onBack: () => void;
	onConnected: (connection: OnboardingConnection) => void;
	onOpenLocalModels: () => void;
	onSkip: () => void;
}) {
	const { user, refreshAccount } = useAccount();
	const { capabilities } = useFeatureFlags();
	const signUpPaused = !capabilities.canSignUp;
	const aurocodeRemoved = !capabilities.canUseAurocodeProvider;
	const [chosenMethod, setSelectedMethod] = useState<SetupMethod>();
	const selectedMethod = chosenMethod ?? (signUpPaused ? "api-key" : "aurocode");
	const [aurocodeKeyFormExpanded, setAurocodeKeyFormExpanded] = useState(false);
	const {
		signIn: signInWithAurocode,
		cancelSignIn: cancelSignInWithAurocode,
		signingIn,
		cancelling,
		error: signInError,
	} = useAurocodeSignIn({
		onSuccess: async (signal) => {
			if (signal.aborted) {
				// Credentials may have been saved before cancellation reached the backend.
				void refreshAccount();
				return;
			}
			await refreshAccount();
			if (signal.aborted) return;
			// Removed stage: sign-in is allowed, but Aurocode never becomes the active provider.
			if (aurocodeRemoved) {
				setSelectedMethod("api-key");
				return;
			}
			rememberProviderSelection({ id: "aurocode" });
			onConnected({ kind: "aurocode" });
		},
		onSettled: invalidateProviderCatalogCache,
	});
	const deviceUserCode = useOAuthUserCode(signingIn);
	const [aurocodeApiKey, setAurocodeApiKey] = useState("");
	const [aurocodeKeySaving, setAurocodeKeySaving] = useState(false);
	const [aurocodeKeyError, setAurocodeKeyError] = useState<string | null>(null);

	const connectWithAurocodeApiKey = useCallback(async () => {
		const key = aurocodeApiKey.trim();
		if (!key) {
			return;
		}
		setAurocodeKeySaving(true);
		setAurocodeKeyError(null);
		try {
			await desktopClient.invoke("save_provider_settings", {
				provider: "aurocode",
				enabled: true,
				api_key: key,
			});
			// Verify the key against the account API before advancing; the
			// account context swallows errors, so an invalid key would
			// otherwise onboard the user into a broken signed-in state.
			try {
				const verified = await desktopClient.invoke("aurocode_account", {
					action: "aurocodeAccount",
					operation: "fetchMe",
				});
				// A typed not-authenticated result means the sidecar found no
				// usable credential after the save — the key did not stick.
				if (isAurocodeAccountNotAuthenticatedResult(verified)) {
					throw new Error("no Aurocode account credentials were found");
				}
			} catch (verifyError) {
				// Roll back the persisted key so an unusable credential does
				// not linger in provider settings.
				await desktopClient
					.invoke("save_provider_settings", {
						provider: "aurocode",
						api_key: "",
					})
					.catch(() => undefined);
				throw new Error(
					`the key could not be verified (${getErrorMessage(verifyError)})`,
				);
			}
			await refreshAccount();
			if (aurocodeRemoved) {
				setAurocodeKeyFormExpanded(false);
				setSelectedMethod("api-key");
				return;
			}
			rememberProviderSelection({ id: "aurocode" });
			onConnected({ kind: "aurocode" });
		} catch (error) {
			setAurocodeKeyError(getErrorMessage(error));
		} finally {
			// Credentials may have been saved (or rolled back); drop the
			// short-lived catalog cache so consumers reload the persisted state.
			invalidateProviderCatalogCache();
			setAurocodeKeySaving(false);
		}
	}, [aurocodeApiKey, aurocodeRemoved, onConnected, refreshAccount]);

	const aurocodeBusy = signingIn || aurocodeKeySaving;

	const [providers, setProviders] = useState<Provider[]>([]);
	const [providersLoading, setProvidersLoading] = useState(true);
	const [providersError, setProvidersError] = useState<string | null>(null);
	const [selectedProviderId, setSelectedProviderId] = useState("");
	const [apiKey, setApiKey] = useState("");
	const [saving, setSaving] = useState(false);
	const [saveError, setSaveError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;
		async function loadProviders() {
			try {
				const payload = await fetchProviderCatalog();
				if (cancelled) {
					return;
				}
				setProviders(sortProvidersForApiKeySetup(payload.providers ?? []));
				setProvidersError(null);
			} catch (error) {
				if (cancelled) {
					return;
				}
				setProvidersError(getErrorMessage(error));
			} finally {
				if (!cancelled) {
					setProvidersLoading(false);
				}
			}
		}
		void loadProviders();
		return () => {
			cancelled = true;
		};
	}, []);

	const selectedProvider =
		providers.find((provider) => provider.id === selectedProviderId) ?? null;
	const selectedProviderKeyUrl = selectedProvider
		? getProviderApiKeyUrl(selectedProvider)
		: null;

	const connectProvider = useCallback(async () => {
		if (!selectedProvider || !apiKey.trim()) {
			return;
		}
		setSaving(true);
		setSaveError(null);
		try {
			await desktopClient.invoke("save_provider_settings", {
				provider: selectedProvider.id,
				enabled: true,
				api_key: apiKey.trim(),
			});
			rememberProviderSelection({
				id: selectedProviderId,
				defaultModelId: selectedProvider.defaultModelId,
			});
			onConnected({
				kind: "provider",
				providerName: selectedProvider.name,
			});
		} catch (error) {
			setSaveError(getErrorMessage(error));
		} finally {
			// Onboarding completion remounts the chat pane to reload provider
			// credentials; drop the short-lived catalog cache so that reload
			// sees the just-saved key rather than a pre-save copy.
			invalidateProviderCatalogCache();
			setSaving(false);
		}
	}, [apiKey, onConnected, selectedProvider, selectedProviderId]);

	const recommendedBadge = (
		<Badge
			className="-mt-2 rounded-sm border-primary/30 bg-primary/10 px-1.5 !pt-[0.3rem] !pb-[0.2rem] text-primary-emphasis"
			variant="outline"
		>
			Recommended
		</Badge>
	);
	// Without sign-ups, Aurocode sign-in is for existing accounts and goes last,
	// and the local model is the recommended start.
	const aurocodeCard = (
		<SetupOptionCard
			id="aurocode"
			onSelect={() => setSelectedMethod("aurocode")}
			selectLabel={signUpPaused ? "Sign in to Aurocode" : "Sign in with Aurocode"}
			selected={selectedMethod === "aurocode"}
		>
			<SetupOptionHeader
				accessory={signUpPaused ? null : recommendedBadge}
				description={
					signUpPaused ? (
						"Use your existing Aurocode account"
					) : (
						<ul className="flex flex-col gap-1">
							{AUROCODE_SIGN_IN_BENEFITS.map((benefit) => (
								<li className="flex gap-2" key={benefit}>
									<Check
										aria-hidden="true"
										className="mt-0.5 size-3.5 shrink-0 text-primary"
									/>
									<span>{benefit}</span>
								</li>
							))}
						</ul>
					)
				}
				icon={<AurocodeLogo className="size-5" />}
				title={signUpPaused ? "Sign in to Aurocode" : "Sign in with Aurocode"}
			/>
			{user ? (
				<div className="mt-6 flex flex-wrap items-center justify-end gap-6">
					<p className="text-sm text-muted-foreground">
						Signed in as{" "}
						<span className="font-medium">
							{user.displayName || user.email}
						</span>
					</p>
					{aurocodeRemoved ? (
						<p className="text-sm text-muted-foreground">
							Choose another provider to continue.
						</p>
					) : (
						<Button
							onClick={() => {
								rememberProviderSelection({ id: "aurocode" });
								onConnected({ kind: "aurocode" });
							}}
							size="md"
							tone="accent"
							type="button"
							variant="fill"
						>
							Continue
						</Button>
					)}
				</div>
			) : (
				<div className="mt-8 ml-12 flex flex-wrap items-center gap-1 max-[720px]:ml-0">
					<Button
						disabled={aurocodeBusy}
						onClick={() => void signInWithAurocode()}
						size="md"
						tone="accent"
						type="button"
						variant="fill"
					>
						{signingIn && <Loader2 className="size-4 animate-spin" />}
						{signingIn ? "Waiting for browser..." : "Sign in"}
					</Button>
					{signingIn ? (
						<Button
							disabled={cancelling}
							onClick={() => void cancelSignInWithAurocode()}
							size="md"
							tone="neutral"
							type="button"
							variant="ghost"
						>
							Cancel
						</Button>
					) : signUpPaused ? null : (
						<Button
							onClick={() => void openExternalUrl(CREATE_ACCOUNT_URL)}
							size="md"
							tone="neutral"
							type="button"
							variant="ghost"
						>
							Sign up
						</Button>
					)}
				</div>
			)}
			{!user && signingIn && deviceUserCode ? (
				<p className="mt-4 ml-12 text-sm text-muted-foreground max-[720px]:ml-0">
					Confirm this code in your browser:{" "}
					<span className="font-mono font-medium text-foreground">
						{deviceUserCode}
					</span>
				</p>
			) : null}
			{signInError ? (
				<p
					className="mt-6 ml-12 text-xs text-destructive max-[720px]:ml-0"
					role="alert"
				>
					Sign in failed: {signInError}
				</p>
			) : null}
			{!user ? (
				<div className="mt-6 ml-10 -mb-2 max-[720px]:ml-0">
					<Button
						aria-controls="onboarding-aurocode-key-form"
						aria-expanded={aurocodeKeyFormExpanded}
						disabled={aurocodeBusy}
						onClick={() => {
							setSelectedMethod("aurocode");
							setAurocodeKeyFormExpanded(!aurocodeKeyFormExpanded);
						}}
						size="xs"
						tone="neutral"
						type="button"
						variant="ghost"
					>
						Use a Aurocode API key
						<ChevronDown aria-hidden="true" className="size-3.5" />
					</Button>
					<ExpandablePanel
						data-onboarding-aurocode-key-form
						expanded={aurocodeKeyFormExpanded}
						id="onboarding-aurocode-key-form"
					>
						<div className="flex flex-col gap-2 pt-3 ml-2 max-[720px]:ml-0">
							<div className="flex flex-wrap items-center gap-2">
								<Input
									aria-label="Aurocode API key"
									autoComplete="off"
									className="min-w-52 flex-1 bg-background"
									disabled={aurocodeKeySaving}
									onChange={(event) => {
										setAurocodeApiKey(event.target.value);
										setAurocodeKeyError(null);
									}}
									onKeyDown={(event) => {
										if (
											event.key === "Enter" &&
											aurocodeApiKey.trim() &&
											!aurocodeKeySaving
										) {
											void connectWithAurocodeApiKey();
										}
									}}
									placeholder="Aurocode API key"
									type="password"
									value={aurocodeApiKey}
								/>
								<Button
									disabled={!aurocodeApiKey.trim() || aurocodeKeySaving}
									onClick={() => void connectWithAurocodeApiKey()}
									size="md"
									tone="accent"
									type="button"
									variant="fill"
								>
									{aurocodeKeySaving ? (
										<Loader2 className="size-4 animate-spin" />
									) : null}
									{aurocodeKeySaving ? "Connecting..." : "Connect"}
								</Button>
							</div>
							<Button
								className="self-start -ml-1 mt-1"
								disabled={aurocodeKeySaving}
								onClick={() => void openExternalUrl(AUROCODE_DASHBOARD_URL)}
								size="xs"
								tone="neutral"
								type="button"
								variant="ghost"
							>
								Find your key
								<ExternalLink className="size-3" />
							</Button>
							{aurocodeKeyError ? (
								<p className="text-xs text-destructive" role="alert">
									Failed to save API key: {aurocodeKeyError}
								</p>
							) : null}
						</div>
					</ExpandablePanel>
				</div>
			) : null}
		</SetupOptionCard>
	);

	return (
		<OnboardingContent surface="panel">
			<div className="flex flex-col">
				<IconButton
					aria-label="Back"
					className="-ml-2"
					onClick={onBack}
					size="md"
					tone="neutral"
					type="button"
					variant="ghost"
				>
					<ArrowLeft className="size-4" />
				</IconButton>
				<h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground">
					Set up Aurocode
				</h1>
				<p className="mt-4 text-sm text-muted-foreground">
					Choose how Aurocode connects to models. You can add more providers
					anytime in Settings.
				</p>
			</div>

			<div className="mt-8 flex flex-col gap-3">
				{signUpPaused ? null : aurocodeCard}
				<SetupOptionCard
					id="local"
					onSelect={() => {
						setSelectedMethod("local");
						setAurocodeKeyFormExpanded(false);
					}}
					selectLabel="Run local model"
					selected={selectedMethod === "local"}
				>
					<SetupOptionHeader
						accessory={signUpPaused ? recommendedBadge : null}
						description="An open model runs on your own hardware with Ollama or LM Studio. Free, no account, and your code stays on this machine."
						icon={<Laptop className="size-4" />}
						title="Run local model"
					/>
					<ExpandablePanel expanded={selectedMethod === "local"}>
						<div className="flex justify-end pt-6">
							<Button
								onClick={onOpenLocalModels}
								size="md"
								tone="accent"
								type="button"
								variant="fill"
							>
								Choose a local model
							</Button>
						</div>
					</ExpandablePanel>
				</SetupOptionCard>
				<SetupOptionCard
					id="api-key"
					onSelect={() => {
						setSelectedMethod("api-key");
						setAurocodeKeyFormExpanded(false);
					}}
					selectLabel="Use your own API key"
					selected={selectedMethod === "api-key"}
				>
					<SetupOptionHeader
						description="Anthropic, OpenAI, OpenRouter, and more."
						icon={<KeyRound className="size-4" />}
						title="Use your own API key"
					/>
					<ExpandablePanel
						data-onboarding-api-key-form
						expanded={selectedMethod === "api-key"}
					>
						<div className="flex flex-col gap-3 pt-6">
							{providersError ? (
								<p className="text-xs text-destructive" role="alert">
									Failed to load providers: {providersError}
								</p>
							) : (
								<Select
									disabled={saving}
									onValueChange={(value) => {
										setSelectedProviderId(value);
										setSaveError(null);
									}}
									value={selectedProviderId || undefined}
								>
									<SelectTrigger
										aria-label="Provider"
										className="w-full bg-background"
									>
										<SelectValue
											placeholder={
												providersLoading
													? "Loading providers..."
													: "Choose a provider"
											}
										/>
									</SelectTrigger>
									<SelectContent>
										{providers.map((provider) => (
											<SelectItem key={provider.id} value={provider.id}>
												{provider.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							)}
							<Input
								aria-label="API key"
								autoComplete="off"
								className="bg-background"
								disabled={saving}
								onChange={(event) => {
									setApiKey(event.target.value);
									setSaveError(null);
								}}
								placeholder={
									selectedProvider
										? `${selectedProvider.name} API key`
										: "API key"
								}
								type="password"
								value={apiKey}
							/>
							<div className="flex flex-wrap items-center justify-end gap-2">
								{selectedProvider && selectedProviderKeyUrl ? (
									<Button
										className="mr-auto"
										disabled={saving}
										onClick={() => void openExternalUrl(selectedProviderKeyUrl)}
										size="xs"
										tone="neutral"
										type="button"
										variant="ghost"
									>
										{selectedProvider.docLabel ||
											`Get a ${selectedProvider.name} API key`}
										<ExternalLink className="size-3.5" />
									</Button>
								) : null}
								<Button
									disabled={!selectedProvider || !apiKey.trim() || saving}
									onClick={() => void connectProvider()}
									size="md"
									tone="accent"
									type="button"
									variant="fill"
								>
									{saving ? <Loader2 className="size-4 animate-spin" /> : null}
									{saving ? "Connecting..." : "Connect"}
								</Button>
							</div>
							{saveError ? (
								<p className="text-xs text-destructive" role="alert">
									Failed to save provider: {saveError}
								</p>
							) : null}
						</div>
					</ExpandablePanel>
				</SetupOptionCard>
				{signUpPaused ? aurocodeCard : null}
			</div>

			<div className="mt-5 flex justify-center">
				<Button
					onClick={onSkip}
					size="sm"
					tone="neutral"
					type="button"
					variant="ghost"
				>
					Skip
				</Button>
			</div>
		</OnboardingContent>
	);
}

/**
 * Offers to bring session history over from other coding tools. Scans once
 * on entry and silently advances when there is nothing to import, so only
 * people who actually have Claude Code / Codex / opencode history ever see
 * this step. After a successful import, onFinish closes onboarding directly
 * — a second "you're all set" screen right after the import confirmation
 * reads as a loop, not a finish.
 */
function ImportHistoryStep({
	onContinue,
	onFinish,
}: {
	onContinue: () => void;
	onFinish: () => void;
}) {
	const [found, setFound] = useState<{
		count: number;
		tools: SessionImportTool[];
	} | null>(null);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [imported, setImported] = useState(false);

	// The parent recreates onContinue every render, and importing itself
	// re-renders the app shell (history refresh). Keep the callback in a ref
	// so the scan effect runs exactly once per step entry: a re-scan after
	// importing would see zero remaining sessions and auto-advance out from
	// under the user's own import confirmation.
	const skipRef = useRef(onContinue);
	useEffect(() => {
		skipRef.current = onContinue;
	});

	useEffect(() => {
		let cancelled = false;
		(async () => {
			try {
				const response =
					await desktopClient.invoke<ListImportableSessionsResponse>(
						"list_importable_sessions",
						{},
						{ timeoutMs: 120_000 },
					);
				if (cancelled) return;
				const sessions = (response.sessions ?? []).filter(
					(session) => !session.alreadyImportedSessionId,
				);
				if (sessions.length === 0) {
					skipRef.current();
					return;
				}
				const tools = SESSION_IMPORT_TOOL_ORDER.filter((tool) =>
					sessions.some((session) => session.tool === tool),
				);
				setFound({ count: sessions.length, tools });
			} catch {
				// Onboarding must never dead-end on a scan failure.
				if (!cancelled) skipRef.current();
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);

	if (!found) {
		return (
			<OnboardingContent surface="transparent">
				<div className="flex flex-col items-center py-10 text-center">
					<Loader2
						aria-hidden="true"
						className="size-6 animate-spin text-muted-foreground"
					/>
					<p className="mt-4 text-md text-muted-foreground">
						Checking for session history from other tools…
					</p>
					<Button
						className="mt-8"
						onClick={onContinue}
						size="sm"
						type="button"
						variant="ghost"
					>
						Skip
					</Button>
				</div>
			</OnboardingContent>
		);
	}

	const toolList = found.tools
		.map((tool) => SESSION_IMPORT_TOOL_LABELS[tool])
		.join(found.tools.length === 2 ? " and " : ", ");

	return (
		<OnboardingContent surface="transparent">
			<div className="flex flex-col items-center py-4 text-center">
				<Import aria-hidden="true" className="size-10 text-primary" />
				<h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground">
					Bring your history with you
				</h1>
				<p className="mt-3 text-md text-muted-foreground">
					{imported
						? "Your sessions are in Aurocode's history now. You can import more anytime from the Sessions page."
						: `Aurocode found ${found.count} session${found.count === 1 ? "" : "s"} from ${toolList} on this machine. Import them to keep your past conversations — and continue them here.`}
				</p>
				{imported ? (
					<Button
						className="mt-8 w-full max-w-64"
						onClick={onFinish}
						size="lg"
						tone="accent"
						type="button"
						variant="fill"
					>
						Start building
					</Button>
				) : (
					<>
						<Button
							className="mt-8 w-full max-w-64"
							onClick={() => setDialogOpen(true)}
							size="lg"
							tone="accent"
							type="button"
							variant="fill"
						>
							Choose sessions to import
						</Button>
						<Button
							className="mt-3"
							onClick={onContinue}
							size="sm"
							type="button"
							variant="ghost"
						>
							Skip for now
						</Button>
					</>
				)}
				<ImportSessionsDialog
					onImported={() => setImported(true)}
					onOpenChange={setDialogOpen}
					open={dialogOpen}
				/>
			</div>
		</OnboardingContent>
	);
}

/**
 * Shown after a Aurocode sign-in: the free models available right now (from the
 * same feed as the composer's Free tier, bundled fallback offline) and the
 * AurocodePass upsell. The feed is display-only here; the user picks a model in
 * the composer.
 */
function AurocodeModelsSummary() {
	const { capabilities } = useFeatureFlags();
	const [freeModels, setFreeModels] = useState<
		NonNullable<AurocodeRecommendedModelsResponse["free"]>
	>([]);

	useEffect(() => {
		let cancelled = false;
		desktopClient
			.invoke<AurocodeRecommendedModelsResponse>("list_aurocode_recommended_models")
			.then((response) => {
				if (!cancelled) {
					setFreeModels(response?.free ?? []);
				}
			})
			.catch(() => {
				// The upsell still renders without the model list.
			});
		return () => {
			cancelled = true;
		};
	}, []);

	if (!capabilities.canSignUp) return null;
	return (
		<div
			className="mt-6 w-full rounded-xl border border-border bg-background p-5 text-left"
			data-onboarding-aurocode-models
		>
			{freeModels.length > 0 ? (
				<>
					<h2 className="text-sm font-semibold text-foreground">Free models</h2>
					<p className="mt-1 text-xs text-muted-foreground">
						Try with limited usage at no cost.
					</p>
					<ul className="mt-3 flex flex-wrap gap-1.5">
						{freeModels.map((model) => (
							<li key={model.id}>
								<Badge variant="outline">
									{model.name?.trim() || model.id}
								</Badge>
							</li>
						))}
					</ul>
					<div className="my-4 border-t border-border" />
				</>
			) : null}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="min-w-0 flex-1">
					<h2 className="text-sm font-semibold text-foreground">AurocodePass</h2>
					<p className="mt-1 text-xs text-muted-foreground">
						Generous usage across the best open weights models like DeepSeek,
						Kimi, and GLM.
					</p>
				</div>
				<Button
					onClick={() => void openExternalUrl(AUROCODE_PASS_SUBSCRIBE_URL)}
					size="sm"
					tone="neutral"
					type="button"
					variant="surface"
				>
					Get AurocodePass
					<ExternalLink className="size-3.5" />
				</Button>
			</div>
		</div>
	);
}

function DoneStep({
	connection,
	onFinish,
}: {
	connection: OnboardingConnection | null;
	onFinish: () => void;
}) {
	return (
		<OnboardingContent surface="transparent">
			<div className="flex flex-col items-center py-4 text-center">
				<CheckCircle2 aria-hidden="true" className="size-10 text-primary" />
				<h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground">
					You&apos;re all set
				</h1>
				<p className="mt-3 text-md text-muted-foreground">
					{connection?.kind === "provider"
						? `${connection.providerName} is connected.`
						: "Your Aurocode account is connected."}
				</p>
				{connection?.kind === "aurocode" ? <AurocodeModelsSummary /> : null}
				<Button
					className="mt-8 w-full max-w-64"
					onClick={onFinish}
					size="lg"
					tone="accent"
					type="button"
					variant="fill"
				>
					Start building
				</Button>
			</div>
		</OnboardingContent>
	);
}

export function OnboardingView({
	onComplete,
	onOpenLocalModels,
	initialStep = "welcome",
}: {
	onComplete: () => void;
	/** Finishes setup and opens the Local Models page, which has the rest. */
	onOpenLocalModels: () => void;
	initialStep?: OnboardingStep;
}) {
	const [step, setStep] = useState<OnboardingStep>(initialStep);
	const [connection, setConnection] = useState<OnboardingConnection | null>(
		null,
	);
	const { flags } = useFeatureFlags();
	const githubStepEnabled = isFeatureEnabled(
		flags,
		GITHUB_ONBOARDING_FEATURE_FLAG,
	);

	return (
		<div className="relative h-full w-full overflow-y-auto bg-background">
			<div className="relative flex min-h-full w-full items-center justify-center overflow-hidden p-6">
				<div
					className={
						step === "done"
							? "pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2"
							: "pointer-events-none absolute inset-0"
					}
					data-onboarding-grid={step}
				>
					<AgentWelcomeHero
						interactive={step !== "done"}
						layout={step === "done" ? "wide-grid" : "full-bleed"}
						variant="grid-only"
					/>
				</div>
				{step === "welcome" ? (
					<WelcomeStep onContinue={() => setStep("connect")} />
				) : step === "connect" ? (
					<ConnectStep
						onBack={() => setStep("welcome")}
						onConnected={(nextConnection) => {
							setConnection(nextConnection);
							// The GitHub integration lives on the Aurocode account, so the
							// step only applies when one is connected
							setStep(
								nextConnection.kind === "aurocode" && githubStepEnabled
									? "github"
									: "import",
							);
						}}
						onOpenLocalModels={onOpenLocalModels}
						onSkip={onComplete}
					/>
				) : step === "github" ? (
					<OnboardingContent surface="panel">
						<GitHubConnectStep onContinue={() => setStep("import")} />
					</OnboardingContent>
				) : step === "import" ? (
					<ImportHistoryStep
						onContinue={() => setStep("done")}
						onFinish={onComplete}
					/>
				) : (
					<DoneStep connection={connection} onFinish={onComplete} />
				)}
			</div>
		</div>
	);
}
