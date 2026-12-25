import { VSCodeButton, VSCodeLink } from "@vscode/webview-ui-toolkit/react"
import { AurocodeAuthStatus } from "@/components/account/AurocodeAuthStatus"
import { useAurocodeSignIn } from "@/context/AurocodeAuthContext"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { useAurocodeProviderCapabilities } from "@/hooks/useAurocodeProviderCapabilities"
import AurocodeLogoVariable from "../../assets/AurocodeLogoVariable"
import { AurocodePassWelcomeCallout } from "./AurocodePassCard"

// export const AccountWelcomeView = () => (
// 	<div className="flex flex-col items-center pr-3 gap-2.5">
// 		<AurocodeLogoWhite className="size-16 mb-4" />
export const AccountWelcomeView = () => {
	const { environment } = useExtensionState()
	const { canSignUp } = useAurocodeProviderCapabilities()
	const { isLoginLoading, authStatusMessage, handleSignIn } = useAurocodeSignIn()

	return (
		<div className="flex flex-col items-center gap-2.5">
			<AurocodeLogoVariable className="size-16 mb-4" environment={environment} />

			<p>
				{canSignUp
					? "Sign up for an account to get access to the latest models, billing dashboard to view usage and credits, and more upcoming features."
					: "Sign in to your Aurocode account to view usage and billing."}
			</p>

			<AurocodePassWelcomeCallout />

			<VSCodeButton className="w-full mb-4" disabled={isLoginLoading} onClick={handleSignIn}>
				{canSignUp ? "Sign up with Aurocode" : "Sign in to Aurocode"}
				{isLoginLoading && (
					<span className="ml-1 animate-spin">
						<span className="codicon codicon-refresh" />
					</span>
				)}
			</VSCodeButton>

			<AurocodeAuthStatus message={authStatusMessage} />

			<p className="text-(--vscode-descriptionForeground) text-xs text-center m-0">
				By continuing, you agree to the <VSCodeLink href="https://aurocode.bot/tos">Terms of Service</VSCodeLink> and{" "}
				<VSCodeLink href="https://aurocode.bot/privacy">Privacy Policy.</VSCodeLink>
			</p>
		</div>
	)
}
