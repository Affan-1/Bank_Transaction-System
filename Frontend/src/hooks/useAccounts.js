import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAccount, getAccounts, lookupAccount } from "@/api/accounts";

export const ACCOUNTS_QUERY_KEY = ["accounts"];

/**
 * Fetches all accounts owned by the authenticated user.
 */
export function useAccounts() {
  const query = useQuery({
    queryKey: ACCOUNTS_QUERY_KEY,
    queryFn: getAccounts,
    staleTime: 30 * 1000,
  });

  const accounts = Array.isArray(query.data?.accounts) ? query.data.accounts : [];

  return {
    ...query,
    accounts,
  };
}

/**
 * Creates a new PKR ACTIVE account and refreshes the accounts cache.
 */
export function useCreateAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAccount,
    retry: false,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
    },
  });
}

/**
 * Looks up a recipient account by ObjectId before sending money.
 * @param {string} accountId
 * @param {{ enabled?: boolean }} [options]
 */
export function useAccountLookup(accountId, options = {}) {
  const trimmed = (accountId || "").trim();
  return useQuery({
    queryKey: ["account-lookup", trimmed],
    queryFn: () => lookupAccount(trimmed),
    enabled: Boolean(options.enabled && trimmed.length === 24),
    retry: false,
    staleTime: 30 * 1000,
  });
}
