import apiClient from "./client";

/**
 * Fetches all accounts belonging to the logged-in user.
 * @returns {Promise<{ accounts: Array<{ _id: string, user: string, status: string, currency: string, createdAt: string, updatedAt: string }> }>}
 */
export async function getAccounts() {
  const { data } = await apiClient.get("/account");
  return data;
}

/**
 * Creates a new PKR ACTIVE bank account for the logged-in user.
 * @returns {Promise<{ account: { _id: string, user: string, status: string, currency: string, createdAt: string, updatedAt: string } }>}
 */
export async function createAccount() {
  const { data } = await apiClient.post("/account");
  return data;
}

/**
 * Fetches the authoritative ledger balance for a specific account.
 * @param {string} accountId
 * @returns {Promise<{ accountId: string, balance: number }>}
 */
export async function getAccountBalance(accountId) {
  const { data } = await apiClient.get(`/account/balance/${encodeURIComponent(accountId)}`);
  return data;
}

/**
 * Looks up a recipient account before sending money.
 * Endpoint contract: GET /api/account/lookup/:accountId
 * @param {string} accountId
 * @returns {Promise<{ accountId: string, ownerName: string, currency: string, status: string }>}
 */
export async function lookupAccount(accountId) {
  const { data } = await apiClient.get(`/account/lookup/${encodeURIComponent(accountId)}`);
  return data;
}
