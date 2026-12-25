import { Mode } from "@shared/storage/types"
import { AurocodeAccountInfoCard } from "../AurocodeAccountInfoCard"
import AurocodeModelPicker from "../AurocodeModelPicker"

/**
 * Props for the AurocodeProvider component
 */
interface AurocodeProviderProps {
	showModelOptions: boolean
	isPopup?: boolean
	currentMode: Mode
	initialModelTab?: "recommended" | "free"
}

/**
 * The Aurocode provider configuration component
 */
export const AurocodeProvider = ({ showModelOptions, isPopup, currentMode, initialModelTab }: AurocodeProviderProps) => {
	return (
		<div>
			{/* Aurocode Account Info Card */}
			<div style={{ marginBottom: 14, marginTop: 4 }}>
				<AurocodeAccountInfoCard />
			</div>

			{showModelOptions && (
				<AurocodeModelPicker
					currentMode={currentMode}
					initialTab={initialModelTab}
					isPopup={isPopup}
					showProviderRouting={true}
				/>
			)}
		</div>
	)
}
