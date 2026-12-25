declare const __AUROCODE_DASHBOARD_RUNTIME_DIR__: string | undefined;

export function resolveEmbeddedDashboard(): string | undefined {
	return typeof __AUROCODE_DASHBOARD_RUNTIME_DIR__ === "undefined"
		? undefined
		: __AUROCODE_DASHBOARD_RUNTIME_DIR__;
}
