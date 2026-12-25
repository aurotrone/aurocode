import type {
	AurocodeAccountActionRequest,
	ProviderActionRequest,
} from "@aurocode/shared";
import type {
	AurocodeAccountBalance,
	AurocodeAccountOrganization,
	AurocodeAccountOrganizationBalance,
	AurocodeAccountOrganizationUsageTransaction,
	AurocodeAccountPaymentTransaction,
	AurocodeAccountUsageTransaction,
	AurocodeAccountUser,
	FeaturebaseTokenResponse,
	UserCurrentPlan,
} from "./types";

export interface AurocodeAccountOperations {
	fetchMe(): Promise<AurocodeAccountUser>;
	fetchBalance(userId?: string): Promise<AurocodeAccountBalance>;
	fetchUsageTransactions(
		userId?: string,
	): Promise<AurocodeAccountUsageTransaction[]>;
	fetchPaymentTransactions(
		userId?: string,
	): Promise<AurocodeAccountPaymentTransaction[]>;
	fetchUserOrganizations(): Promise<AurocodeAccountOrganization[]>;
	fetchOrganizationBalance(
		organizationId: string,
	): Promise<AurocodeAccountOrganizationBalance>;
	fetchOrganizationUsageTransactions(input: {
		organizationId: string;
		memberId?: string;
	}): Promise<AurocodeAccountOrganizationUsageTransaction[]>;
	switchAccount(organizationId?: string | null): Promise<void>;
	fetchFeaturebaseToken?(): Promise<FeaturebaseTokenResponse | undefined>;
	fetchCurrentUserPlan?(): Promise<UserCurrentPlan | undefined>;
}

export function isAurocodeAccountActionRequest(
	request: ProviderActionRequest,
): request is AurocodeAccountActionRequest {
	return request.action === "aurocodeAccount";
}

export async function executeAurocodeAccountAction(
	request: AurocodeAccountActionRequest,
	service: AurocodeAccountOperations,
): Promise<unknown> {
	switch (request.operation) {
		case "fetchMe":
			return service.fetchMe();
		case "fetchBalance":
			return service.fetchBalance(request.userId);
		case "fetchUsageTransactions":
			return service.fetchUsageTransactions(request.userId);
		case "fetchPaymentTransactions":
			return service.fetchPaymentTransactions(request.userId);
		case "fetchUserOrganizations":
			return service.fetchUserOrganizations();
		case "fetchOrganizationBalance":
			return service.fetchOrganizationBalance(request.organizationId);
		case "fetchOrganizationUsageTransactions":
			return service.fetchOrganizationUsageTransactions({
				organizationId: request.organizationId,
				memberId: request.memberId,
			});
		case "switchAccount":
			await service.switchAccount(request.organizationId);
			return { updated: true };
		case "fetchFeaturebaseToken":
			return service.fetchFeaturebaseToken?.();
		case "fetchCurrentUserPlan":
			return service.fetchCurrentUserPlan?.();
		default: {
			const exhaustive: never = request;
			throw new Error(
				`Unsupported Aurocode account operation: ${String(exhaustive)}`,
			);
		}
	}
}

export interface ProviderActionExecutor {
	runProviderAction(request: ProviderActionRequest): Promise<{
		result: unknown;
	}>;
}

export class RpcAurocodeAccountService implements AurocodeAccountOperations {
	private readonly executor: ProviderActionExecutor;

	constructor(executor: ProviderActionExecutor) {
		this.executor = executor;
	}

	public async fetchMe(): Promise<AurocodeAccountUser> {
		return this.request<AurocodeAccountUser>({
			action: "aurocodeAccount",
			operation: "fetchMe",
		});
	}

	public async fetchBalance(userId?: string): Promise<AurocodeAccountBalance> {
		return this.request<AurocodeAccountBalance>({
			action: "aurocodeAccount",
			operation: "fetchBalance",
			...(userId?.trim() ? { userId: userId.trim() } : {}),
		});
	}

	public async fetchUsageTransactions(
		userId?: string,
	): Promise<AurocodeAccountUsageTransaction[]> {
		return this.request<AurocodeAccountUsageTransaction[]>({
			action: "aurocodeAccount",
			operation: "fetchUsageTransactions",
			...(userId?.trim() ? { userId: userId.trim() } : {}),
		});
	}

	public async fetchPaymentTransactions(
		userId?: string,
	): Promise<AurocodeAccountPaymentTransaction[]> {
		return this.request<AurocodeAccountPaymentTransaction[]>({
			action: "aurocodeAccount",
			operation: "fetchPaymentTransactions",
			...(userId?.trim() ? { userId: userId.trim() } : {}),
		});
	}

	public async fetchUserOrganizations(): Promise<AurocodeAccountOrganization[]> {
		return this.request<AurocodeAccountOrganization[]>({
			action: "aurocodeAccount",
			operation: "fetchUserOrganizations",
		});
	}

	public async fetchOrganizationBalance(
		organizationId: string,
	): Promise<AurocodeAccountOrganizationBalance> {
		const orgId = organizationId.trim();
		if (!orgId) {
			throw new Error("organizationId is required");
		}
		return this.request<AurocodeAccountOrganizationBalance>({
			action: "aurocodeAccount",
			operation: "fetchOrganizationBalance",
			organizationId: orgId,
		});
	}

	public async fetchOrganizationUsageTransactions(input: {
		organizationId: string;
		memberId?: string;
	}): Promise<AurocodeAccountOrganizationUsageTransaction[]> {
		const orgId = input.organizationId.trim();
		if (!orgId) {
			throw new Error("organizationId is required");
		}
		return this.request<AurocodeAccountOrganizationUsageTransaction[]>({
			action: "aurocodeAccount",
			operation: "fetchOrganizationUsageTransactions",
			organizationId: orgId,
			...(input.memberId?.trim() ? { memberId: input.memberId.trim() } : {}),
		});
	}

	public async switchAccount(organizationId?: string | null): Promise<void> {
		await this.request<{ updated: boolean }>({
			action: "aurocodeAccount",
			operation: "switchAccount",
			organizationId: organizationId?.trim() || null,
		});
	}

	public async fetchFeaturebaseToken(): Promise<
		FeaturebaseTokenResponse | undefined
	> {
		return this.request<FeaturebaseTokenResponse | undefined>({
			action: "aurocodeAccount",
			operation: "fetchFeaturebaseToken",
		});
	}

	public async fetchCurrentUserPlan(): Promise<UserCurrentPlan | undefined> {
		return this.request<UserCurrentPlan | undefined>({
			action: "aurocodeAccount",
			operation: "fetchCurrentUserPlan",
		});
	}

	private async request<T>(request: AurocodeAccountActionRequest): Promise<T> {
		const response = await this.executor.runProviderAction(request);
		return response.result as T;
	}
}
