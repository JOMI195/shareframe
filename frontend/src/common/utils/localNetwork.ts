export type LocalNetworkPermission = PermissionState | "unsupported";

// Never query 'local-network-access': that name crashes the renderer of older Chrome.
// Insecure pages are denied the permission outright but may still reach the network.
export const queryLocalNetworkPermission = async (): Promise<LocalNetworkPermission> => {
    if (!window.isSecureContext || !navigator.permissions?.query) return "unsupported";
    try {
        const status = await navigator.permissions.query({ name: "local-network" as PermissionName });
        return status.state;
    } catch {
        return "unsupported";
    }
};

// Only meaningful where queryLocalNetworkPermission is supported: other browsers block it as mixed content.
export const isLocalAddressReachable = async (address: string, timeoutMs = 4000): Promise<boolean> => {
    const init: RequestInit & { targetAddressSpace: "local" } = {
        mode: "no-cors",
        credentials: "omit",
        cache: "no-store",
        targetAddressSpace: "local",
        signal: AbortSignal.timeout(timeoutMs),
    };
    try {
        await fetch(`${address}/`, init);
        return true;
    } catch {
        return false;
    }
};
