import { useQueries, useQuery } from "@tanstack/react-query";
import { getAccountBalance } from "@/api/accounts";

/**
 * Returns the query key for a single account balance.
 * @param {string} accountId
 */
export function balanceQueryKey(accountId) {
  return ["balance", accountId];
}

/**
 * Fetches the authoritative balance for one account.
 * @param {string|undefined} accountId
 */
export function useBalance(accountId) {
  return useQuery({
    queryKey: balanceQueryKey(accountId),
    queryFn: () => getAccountBalance(accountId),
    enabled: Boolean(accountId),
    staleTime: 15 * 1000,
  });
}

/**
 * Fetches balances in parallel for a list of accounts (one query per account).
 * Computes a server-derived total balance summary only once balances load.
 * @param {Array<{ _id: string }>} accounts
 */
export function useBalances(accounts = []) {
  const queries = useQueries({
    queries: accounts.map((account) => ({
      queryKey: balanceQueryKey(account._id),
      queryFn: () => getAccountBalance(account._id),
      staleTime: 15 * 1000,
      enabled: Boolean(account._id),
    })),
  });

  const balanceMap = {};
  let totalBalance = 0;
  let loadedCount = 0;

  accounts.forEach((account, index) => {
    const q = queries[index];
    if (q?.isSuccess && q.data && typeof q.data.balance === "number") {
      balanceMap[account._id] = q.data.balance;
      totalBalance += q.data.balance;
      loadedCount += 1;
    }
  });

  const isLoading = accounts.length > 0 && queries.some((q) => q.isLoading);
  const isFetching = queries.some((q) => q.isFetching);
  const isError = accounts.length > 0 && queries.some((q) => q.isError);

  const refetchAll = () => Promise.all(queries.map((q) => q.refetch()));

  return {
    queries,
    balanceMap,
    totalBalance,
    loadedCount,
    isLoading,
    isFetching,
    isError,
    refetchAll,
  };
}
