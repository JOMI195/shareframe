import axiosInstance from '@/services/api';
import { getClearCacheUrl } from '@/assets/endpoints/api/authEndpoints';

const CLEAR_HTTP_CACHE_KEY = 'clearHttpCache';

// The clearing response can take seconds, so the sign-in page sends it in the background.
export const requestHttpCacheClear = () => {
  try {
    sessionStorage.setItem(CLEAR_HTTP_CACHE_KEY, '1');
  } catch {
    // Storage blocked: the cache stays.
  }
};

export const clearHttpCacheIfRequested = () => {
  try {
    if (sessionStorage.getItem(CLEAR_HTTP_CACHE_KEY) === null) return;
    sessionStorage.removeItem(CLEAR_HTTP_CACHE_KEY);
  } catch {
    return;
  }
  axiosInstance.post(getClearCacheUrl()).catch(() => undefined);
};
