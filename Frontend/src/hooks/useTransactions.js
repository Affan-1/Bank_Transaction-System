import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createTransaction,
  getTransactions,
  seedInitialFunds,
} from "@/api/transactions";
import { ACCOUNTS_QUERY_KEY } from "./useAccounts";

/**
 * Returns the query key for transactions with filter parameters.
 * @param {object} filters
 */
export function transactionsQueryKey(filters = {}) {
  return ["transactions", filters];
}

/**
 * Fetches paginated transactions matching the provided filters.
 * @param {{ page?: number, limit?: number, accountId?: string, status?: string }} [filters]
 * @param {{ enabled?: boolean }} [options]
 */
export function useTransactions(filters = {}, options = {}) {
  const normalized = {
    page: filters.page || 1,
    limit: filters.limit || 10,
    ...(filters.accountId && filters.accountId !== "ALL"
      ? { accountId: filters.accountId }
      : {}),
    ...(filters.status && filters.status !== "ALL"
      ? { status: filters.status }
      : {}),
  };

  return useQuery({
    queryKey: transactionsQueryKey(normalized),
    queryFn: () => getTransactions(normalized),
    enabled: options.enabled !== undefined ? options.enabled : true,
    retry: (failureCount, error) => {
      // Do not retry 404 when the endpoint is not yet implemented on the backend
      if (error?.response?.status === 404) return false;
      return failureCount < 1;
    },
    staleTime: 15 * 1000,
    placeholderData: (prev) => prev,
  });
}

/**
 * Mutation for sending money. Never auto-retries and never updates balances optimistically.
 */
export function useSendMoney() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTransaction,
    retry: false,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ["balance"] }),
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
      ]);
    },
  });
}

/**
 * System-user mutation for seeding initial funds. Never auto-retries.
 */
export function useSeedInitialFunds() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: seedInitialFunds,
    retry: false,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ["balance"] }),
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
      ]);
    },
  });
}
