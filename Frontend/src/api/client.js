import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api";

/**
 * Shared Axios instance configured for cookie-based same-origin requests via Vite proxy.
 */
export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 20000,
});

/**
 * Handler registered by the app shell to react to 401 responses cleanly
 * without circular imports between client.js, QueryClient, and router.
 * @type {(() => void) | null}
 */
let unauthorizedHandler = null;
let handlingUnauthorized = false;

/**
 * Registers a callback invoked when any protected endpoint returns 401.
 * @param {() => void} handler
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const AUTH_EXEMPT_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/me",
  "/profile",
];

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    const isExempt = AUTH_EXEMPT_PATHS.some((path) => url.includes(path));

    if (status === 401 && !isExempt && unauthorizedHandler && !handlingUnauthorized) {
      handlingUnauthorized = true;
      try {
        unauthorizedHandler();
      } finally {
        // Release the guard on next tick so future sessions still trigger it
        setTimeout(() => {
          handlingUnauthorized = false;
        }, 500);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
