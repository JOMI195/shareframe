import { Store } from "redux";
import { Persistor } from "redux-persist";
import axios from "axios";
import axiosInstance from "./api";
import {
  signedOut,
  tokenRefreshFulfilled,
} from "@/store/entities/authentication/authentication.slice";
import { RootState } from "@/store";
import { getAuthenticationUrl, getSignInUrl } from "@/assets/endpoints/app/authEndpoints";
import {
  getCsrfUrl,
  getTokenCreateUrl,
  getTokenLogoutUrl,
  getTokenRefreshUrl,
} from "@/assets/endpoints/api/authEndpoints";
import { serverAvailable, serverUnavailable } from "@/store/ui/serverStatus/serverStatus.slice";
import { classifyServerError } from "./serverStatus";
import { clearLocalSession } from "@/common/utils/pwa/clearLocalSession";
import { pushPromptReset } from "@/store/ui/settings/settings.slice";
import { requestHttpCacheClear } from "@/common/utils/clearHttpCache";

// Read by the sign-in page to say why the user is there and where to go back to.
export const SESSION_EXPIRED_KEY = "sessionExpired";

const MAX_AUTH_FAILURES = 2;
let authFailureCount = 0;
let isRefreshing = false;
let serverDown = false;
let loggingOut = false;
// Must always settle, else callers awaiting a queued request hang forever.
let refreshSubscribers: Array<(error?: unknown) => void> = [];
let csrfRequest: Promise<unknown> | null = null;

const reseedCsrf = () =>
  (csrfRequest ??= axiosInstance.get(getCsrfUrl()).finally(() => {
    csrfRequest = null;
  }));

const subscribeTokenRefresh = (cb: (error?: unknown) => void) => {
  refreshSubscribers.push(cb);
};

const settleRefreshSubscribers = (error?: unknown) => {
  const subscribers = refreshSubscribers;
  refreshSubscribers = [];
  subscribers.forEach(cb => cb(error));
};

const apiSetup = (store: Store<RootState>, persistor: Persistor) => {
  const { dispatch } = store;
  serverDown = false;
  loggingOut = false;

  // Only the server can clear the HttpOnly cookies.
  const handleLogout = async () => {
    if (loggingOut) return;
    loggingOut = true;
    try {
      sessionStorage.setItem(SESSION_EXPIRED_KEY, window.location.pathname + window.location.search);
    } catch {
      // Private mode: the sign-in page just shows no hint.
    }
    // Awaited, else the navigation cancels the request.
    await axiosInstance.post(getTokenLogoutUrl()).catch(() => undefined);
    await clearLocalSession();
    dispatch(pushPromptReset());
    dispatch(signedOut());
    await persistor.flush();
    // Only now: a sign-in page shown before the reload would send it and lose it.
    requestHttpCacheClear();
    window.location.href = getAuthenticationUrl() + getSignInUrl();
  };

  axiosInstance.interceptors.response.use(
    (response) => {
      authFailureCount = 0;
      if (serverDown) {
        serverDown = false;
        dispatch(serverAvailable());
      }
      return response;
    },
    async (error) => {
      const outage = classifyServerError(error);
      if (outage) {
        serverDown = true;
        dispatch(serverUnavailable({ maintenance: outage === "maintenance" }));
      }

      const originalRequest = error.config;
      if (!originalRequest) return Promise.reject(error);

      const isCsrfFailure =
        error.response?.status === 403 &&
        String(error.response?.data?.detail ?? "").startsWith("CSRF Failed");

      // Re-seed a missing csrftoken instead of failing every unsafe request.
      if (
        isCsrfFailure &&
        originalRequest.url !== getCsrfUrl() &&
        !originalRequest._csrfRetry
      ) {
        originalRequest._csrfRetry = true;
        try {
          await reseedCsrf();
        } catch {
          return Promise.reject(error);
        }
        return axiosInstance(originalRequest);
      }

      // Don't retry auth endpoints to avoid infinite loops
      const isAuthEndpoint =
        originalRequest.url === getTokenCreateUrl() ||
        originalRequest.url === getTokenRefreshUrl() ||
        originalRequest.url === getTokenLogoutUrl();

      if (!isAuthEndpoint && error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;

        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            subscribeTokenRefresh((refreshError) => {
              if (refreshError) reject(refreshError);
              else resolve(axiosInstance(originalRequest));
            });
          });
        }

        isRefreshing = true;

        try {
          // Direct call: apiMiddleware swallows failures, this must reject.
          await axiosInstance.post(getTokenRefreshUrl());
          dispatch(tokenRefreshFulfilled());

          settleRefreshSubscribers();

          isRefreshing = false;
          authFailureCount = 0;

          return axiosInstance(originalRequest);
        } catch (refreshError) {
          isRefreshing = false;

          // Another tab may have just rotated the shared refresh cookie.
          if (axios.isAxiosError(refreshError) && refreshError.response?.status === 401) {
            try {
              const response = await axiosInstance({ ...originalRequest, _rotatedElsewhere: true });
              settleRefreshSubscribers();
              return response;
            } catch {
              // Still unauthorized: the session really is gone.
            }
          }

          settleRefreshSubscribers(refreshError);
          authFailureCount++;

          if (authFailureCount >= MAX_AUTH_FAILURES) {
            handleLogout();
          }

          return Promise.reject(refreshError);
        }
      }

      // Auth endpoints are excluded: a failed refresh is already counted by the
      // catch above, and counting it twice signs out on a single expired session.
      if (error.response?.status === 401 && !isAuthEndpoint && !originalRequest._rotatedElsewhere) {
        authFailureCount++;

        if (authFailureCount >= MAX_AUTH_FAILURES) {
          handleLogout();
        }
      }

      return Promise.reject(error);
    }
  );
};

export default {
  get: axiosInstance.get,
  post: axiosInstance.post,
  put: axiosInstance.put,
  patch: axiosInstance.patch,
  delete: axiosInstance.delete,
  request: axiosInstance.request,
  options: axiosInstance.options,
  apiSetup,
};
