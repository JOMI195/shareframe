import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isLocalAddressReachable, queryLocalNetworkPermission } from '@/common/utils/localNetwork';

const setPermissions = (value: unknown) =>
  Object.defineProperty(navigator, 'permissions', { configurable: true, value });
const setSecureContext = (value: boolean | undefined) =>
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value });

afterEach(() => {
  setPermissions(undefined);
  setSecureContext(undefined);
  vi.unstubAllGlobals();
});

describe('queryLocalNetworkPermission', () => {
  beforeEach(() => setSecureContext(true));

  it('is unsupported without the Permissions API', async () => {
    setPermissions(undefined);
    expect(await queryLocalNetworkPermission()).toBe('unsupported');
  });

  it('is unsupported where the permission name is unknown', async () => {
    setPermissions({ query: vi.fn().mockRejectedValue(new TypeError('unknown name')) });
    expect(await queryLocalNetworkPermission()).toBe('unsupported');
  });

  // A plain-http page reports 'denied' though it still reaches the frame.
  it('is unsupported on an insecure page', async () => {
    setSecureContext(false);
    setPermissions({ query: vi.fn().mockResolvedValue({ state: 'denied' }) });
    expect(await queryLocalNetworkPermission()).toBe('unsupported');
  });

  it('asks only for the granular name', async () => {
    const query = vi.fn().mockResolvedValue({ state: 'denied' });
    setPermissions({ query });
    expect(await queryLocalNetworkPermission()).toBe('denied');
    expect(query).toHaveBeenCalledWith({ name: 'local-network' });
  });
});

describe('isLocalAddressReachable', () => {
  it('probes the address without credentials as a local request', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null));
    vi.stubGlobal('fetch', fetch);

    expect(await isLocalAddressReachable('http://192.168.1.50')).toBe(true);
    expect(fetch).toHaveBeenCalledWith('http://192.168.1.50/', expect.objectContaining({
      mode: 'no-cors', credentials: 'omit', targetAddressSpace: 'local',
    }));
  });

  it('is unreachable when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    expect(await isLocalAddressReachable('http://192.168.1.50')).toBe(false);
  });

  it('gives up after the timeout', async () => {
    vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
    })));
    expect(await isLocalAddressReachable('http://192.168.1.50', 20)).toBe(false);
  });
});
