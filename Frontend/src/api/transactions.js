import apiClient from "./client";

/**
 * Fetches paginated transaction history involving the user's accounts.
 * Endpoint contract: GET /api/transactions?page=1&limit=10&accountId=...&status=...
 * @param {{ page?: number, limit?: number, accountId?: string, status?: string }} [params]
 * @returns {Promise<{ transactions: Array<object>, page: number, totalPages: number, total: number }>}
 */
export async function getTransactions(params = {}) {
  const query = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.accountId && params.accountId !== "ALL") query.accountId = params.accountId;
  if (params.status && params.status !== "ALL") query.status = params.status;

  const { data } = await apiClient.get("/transactions", { params: query });
  return data;
}

/**
 * Submits a money transfer with a caller-supplied idempotency key.
 * @param {{ fromAccount: string, toAccount: string, amount: number, idempotencyKey: string }} payload
 */
export async function createTransaction(payload) {
  const { data } = await apiClient.post("/transactions", {
    fromAccount: payload.fromAccount,
    toAccount: payload.toAccount,
    amount: Number(payload.amount),
    idempotencyKey: payload.idempotencyKey,
  });
  return data;
}

/**
 * System-user endpoint to credit initial funds into an account.
 * @param {{ toAccount: string, amount: number, idempotencyKey: string }} payload
 */
export async function seedInitialFunds(payload) {
  const { data } = await apiClient.post("/transactions/system/initial-funds", {
    toAccount: payload.toAccount,
    amount: Number(payload.amount),
    idempotencyKey: payload.idempotencyKey,
  });
  return data;
}
