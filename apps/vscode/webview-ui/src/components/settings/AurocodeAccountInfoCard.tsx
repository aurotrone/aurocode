import { StringRequest } from "@shared/proto/aurocode/common"
import { VSCodeButton } from "@vscode/webview-ui-toolkit/react"
import { useEffect, useState } from "react"
import { AurocodeAuthStatus } from "@/components/account/AurocodeAuthStatus"
import { useAurocodeAuth, useAurocodeSignIn } from "@/context/AurocodeAuthContext"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { useAurocodeProviderCapabilities } from "@/hooks/useAurocodeProviderCapabilities"
import { UiServiceClient } from "@/services/grpc-client"

export const AurocodeAccountInfoCard = ({ usageLink }: { usageLink?: string }) => {
	const { aurocodeUser } = useAurocodeAuth()
	const { navigateToAccount } = useExtensionState()
	const { canSignUp } = useAurocodeProviderCapabilities()
	const { isLoginLoading, authStatusMessage, handleSignIn } = useAurocodeSignIn()
	const [didStartLogin, setDidStartLogin] = useState(false)

	const user = aurocodeUser || undefined

	const handleLogin = () => {
		setDidStartLogin(true)
		handleSignIn()
	}

	useEffect(() => {
		if (didStartLogin && user) {
			navigateToAccount()
		}
	}, [didStartLogin, navigateToAccount, user])

	const handleShowAccount = () => {
		if (!usageLink) {
			return navigateToAccount()
		}

		UiServiceClient.openUrl(StringRequest.create({ value: usageLink })).catch((err) => {
			console.error("Failed to open usage link:", err)
		})
	}

	return (
		<div className="max-w-[600px]">
			{user ? (
				<VSCodeButton appearance="secondary" onClick={handleShowAccount}>
					View Billing & Usage
				</VSCodeButton>
			) : (
				<div className="flex flex-col gap-3">
					<VSCodeButton className="mt-0" disabled={isLoginLoading} onClick={handleLogin}>
						{canSignUp ? "Sign Up with Aurocode" : "Sign in to Aurocode"}
						{isLoginLoading && (
							<span className="ml-1 animate-spin">
								<span className="codicon codicon-refresh" />
							</span>
						)}
					</VSCodeButton>
					<AurocodeAuthStatus message={authStatusMessage} />
				</div>
			)}
		</div>
	)
}
