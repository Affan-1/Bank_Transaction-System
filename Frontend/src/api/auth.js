import apiClient from "./client";

/**
 * Registers a new user account.
 * @param {{ username: string, email: string, password: string }} payload
 */
export async function registerUser(payload) {
  const { data } = await apiClient.post("/auth/register", payload);
  return data;
}

/**
 * Signs in a user using email and password. Server sets session cookie.
 * @param {{ email: string, password: string }} payload
 */
export async function loginUser(payload) {
  const { data } = await apiClient.post("/auth/login", payload);
  return data;
}

/**
 * Logs out the current user and clears the server session cookie.
 */
export async function logoutUser() {
  const { data } = await apiClient.post("/auth/logout");
  return data;
}

/**
 * Fetches the currently authenticated user.
 * Calls GET /api/auth/me first; if the backend returns 404 (not yet added),
 * falls back gracefully to GET /profile with isSystemUser: false.
 * @returns {Promise<{ user: { _id: string, username: string, email: string, isSystemUser: boolean, createdAt?: string } }>}
 */
export async function getCurrentUser() {
  try {
    const { data } = await apiClient.get("/auth/me");
    const user = data?.user || data;
    if (!user || !user._id) {
      throw new Error("Invalid session payload");
    }
    return {
      user: {
        ...user,
        isSystemUser: Boolean(user.isSystemUser),
      },
    };
  } catch (error) {
    if (error?.response?.status === 404) {
      // Fallback to root /profile endpoint (proxied by Vite for JSON Accept header)
      const { data } = await apiClient.get("/profile", {
        baseURL: "",
        headers: { Accept: "application/json" },
      });
      const user = data?.user || data;
      if (!user || !user._id) {
        const unauthError = new Error("Not authenticated");
        unauthError.response = { status: 401 };
        throw unauthError;
      }
      return {
        user: {
          ...user,
          isSystemUser: false,
        },
        usedProfileFallback: true,
      };
    }
    throw error;
  }
}
