export interface AurocodeClientIdentity {
	name?: string;
	version?: string;
	platform?: string;
	platformVersion?: string;
}

interface AurocodeClientIdentityGlobal {
	__aurocodeClientIdentity?: AurocodeClientIdentity;
}

function identityHolder(): AurocodeClientIdentityGlobal {
	return globalThis as AurocodeClientIdentityGlobal;
}

export function setAurocodeClientIdentity(
	identity: AurocodeClientIdentity | undefined,
): void {
	identityHolder().__aurocodeClientIdentity = identity;
}

export function getAurocodeClientIdentity(): AurocodeClientIdentity | undefined {
	return identityHolder().__aurocodeClientIdentity;
}
