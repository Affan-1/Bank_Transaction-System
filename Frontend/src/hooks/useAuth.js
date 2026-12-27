import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "@/api/auth";

export const ME_QUERY_KEY = ["me"];

/**
 * Fetches the authenticated user's session state via GET /api/auth/me
 * (with graceful fallback to GET /profile if /api/auth/me returns 404).
 */
export function useAuth() {
  const query = useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: getCurrentUser,
    retry: false,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const user = query.data?.user ?? null;
  const isAuthenticated = Boolean(user && user._id);
  const isSystemUser = Boolean(user?.isSystemUser);
  const usedProfileFallback = Boolean(query.data?.usedProfileFallback);

  return {
    ...query,
    user,
    isAuthenticated,
    isSystemUser,
    usedProfileFallback,
  };
}

/**
 * Logs in the user and refreshes the ["me"] session query.
 */
export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: loginUser,
    retry: false,
    onSuccess: async (data) => {
      // Clear any previous user's cached queries before setting the new session
      queryClient.clear();
      if (data?.user?._id) {
        queryClient.setQueryData(ME_QUERY_KEY, {
          user: {
            ...data.user,
            isSystemUser: Boolean(data.user.isSystemUser),
          },
        });
      }
      await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
  });
}

/**
 * Registers a new user and establishes the session cache.
 */
export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: registerUser,
    retry: false,
    onSuccess: async (data) => {
      queryClient.clear();
      if (data?.user?._id) {
        queryClient.setQueryData(ME_QUERY_KEY, {
          user: {
            ...data.user,
            isSystemUser: Boolean(data.user.isSystemUser),
          },
        });
      }
      await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
  });
}

/**
 * Logs out the current user and clears all TanStack Query caches.
 */
export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logoutUser,
    retry: false,
    onSettled: () => {
      queryClient.clear();
    },
  });
}
