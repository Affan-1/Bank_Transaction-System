import { Link, useNavigate } from "react-router-dom";
import {
  Plus,
  Send,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  Clock,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ShortId } from "@/components/common/ShortId";
import { MoneyText } from "@/components/common/MoneyText";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { useAuth } from "@/hooks/useAuth";
import { useAccounts, useCreateAccount } from "@/hooks/useAccounts";
import { useBalances } from "@/hooks/useBalances";
import { useTransactions } from "@/hooks/useTransactions";
import { formatDateTime, formatMoney, shortId } from "@/lib/format";
import { getErrorMessage, isNotFoundError } from "@/lib/errors";
import { CashflowChart } from "./CashflowChart";

/**
 * Primary authenticated dashboard displaying total balance, accounts,
 * recent activity, and a compact cash flow chart.
 */
export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    accounts,
    isLoading: accountsLoading,
    isError: accountsError,
    error: accountsErrObj,
    refetch: refetchAccounts,
  } = useAccounts();

  const createAccountMutation = useCreateAccount();
  const {
    balanceMap,
    totalBalance,
    isLoading: balancesLoading,
    isFetching: balancesFetching,
    refetchAll: refetchBalances,
    queries: balanceQueries,
  } = useBalances(accounts);

  const txQuery = useTransactions({ page: 1, limit: 5 });
  const chartTxQuery = useTransactions({ page: 1, limit: 30 });

  const recentTransactions = Array.isArray(txQuery.data?.transactions)
    ? txQuery.data.transactions
    : [];
  const chartTransactions = Array.isArray(chartTxQuery.data?.transactions)
    ? chartTxQuery.data.transactions
    : recentTransactions;

  const txUnavailable = txQuery.isError && isNotFoundError(txQuery.error);

  const handleCreateAccount = async () => {
    try {
      const result = await createAccountMutation.mutateAsync();
      const createdId = result?.account?._id;
      toast.success(
        createdId
          ? `New PKR account ${shortId(createdId)} created`
          : "New account created"
      );
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not create a new account."));
    }
  };

  const handleRefreshAll = () => {
    refetchAccounts();
    refetchBalances();
    txQuery.refetch();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${user?.username || "there"}`}
        description="Here is the live overview of your Ledgerly accounts and activity."
        action={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefreshAll}
              disabled={balancesFetching}
              aria-label="Refresh balances"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${balancesFetching ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              type="button"
              onClick={handleCreateAccount}
              disabled={createAccountMutation.isPending}
            >
              {createAccountMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Create new account
            </Button>
          </>
        }
      />

      {/* Total Balance Hero Card */}
      <Card className="overflow-hidden border-0 bg-navy text-white shadow-elevated dark:border dark:border-border">
        <CardContent className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
              Total balance across {accounts.length}{" "}
              {accounts.length === 1 ? "account" : "accounts"}
            </p>
            {accountsLoading || (accounts.length > 0 && balancesLoading) ? (
              <Skeleton className="mt-3 h-10 w-56 bg-white/15" />
            ) : (
              <p className="mt-2 font-display text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
                {formatMoney(totalBalance, "PKR")}
              </p>
            )}
            <p className="mt-2 text-xs text-slate-300">
              Balances are derived directly from the server ledger in PKR.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              asChild
              className="bg-emerald-500 text-navy-dark hover:bg-emerald-400"
            >
              <Link to="/send">
                <Send className="h-4 w-4" />
                Send money
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link to="/transactions">
                View history
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Accounts Section */}
      <section aria-labelledby="dashboard-accounts-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2
            id="dashboard-accounts-heading"
            className="font-display text-lg font-semibold text-foreground"
          >
            Your accounts
          </h2>
          {accounts.length > 0 && (
            <Link
              to="/accounts"
              className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Manage all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {accountsLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-5 space-y-4">
                  <div className="flex justify-between">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-8 w-40" />
                  <Skeleton className="h-9 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : accountsError ? (
          <ErrorState
            title="Could not load accounts"
            description={getErrorMessage(accountsErrObj)}
            onRetry={refetchAccounts}
          />
        ) : accounts.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No accounts yet"
            description="Open your first PKR account to start receiving deposits and sending transfers with Ledgerly."
            action={
              <Button
                onClick={handleCreateAccount}
                disabled={createAccountMutation.isPending}
              >
                {createAccountMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Create your first account
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {accounts.map((account, idx) => {
              const bQuery = balanceQueries[idx];
              const balance = balanceMap[account._id];

              return (
                <Card
                  key={account._id}
                  className="flex flex-col justify-between transition-shadow duration-200 hover:shadow-elevated"
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-muted-foreground">
                          {account.currency || "PKR"} Account
                        </p>
                        <div className="mt-1">
                          <ShortId
                            value={account._id}
                            textClassName="text-sm font-semibold text-foreground"
                            successMessage="Account ID copied"
                          />
                        </div>
                      </div>
                      <StatusBadge status={account.status} />
                    </div>

                    <div className="mt-5">
                      <p className="text-xs text-muted-foreground">Available balance</p>
                      {bQuery?.isLoading ? (
                        <Skeleton className="mt-1.5 h-8 w-36" />
                      ) : bQuery?.isError ? (
                        <div className="mt-1 flex items-center gap-2">
                          <span className="text-xs text-rose-600 dark:text-rose-400">
                            Failed to load
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 px-2 text-xs"
                            onClick={() => bQuery.refetch()}
                          >
                            Retry
                          </Button>
                        </div>
                      ) : (
                        <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                          {formatMoney(balance, account.currency)}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 flex items-center gap-2">
                      <Button
                        size="sm"
                        className="flex-1"
                        disabled={account.status !== "ACTIVE"}
                        onClick={() =>
                          navigate(`/send?from=${encodeURIComponent(account._id)}`)
                        }
                      >
                        <Send className="h-3.5 w-3.5" />
                        Send
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          navigate(`/accounts?selected=${encodeURIComponent(account._id)}`)
                        }
                      >
                        Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Activity + Cashflow Chart */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className={chartTransactions.length > 0 ? "lg:col-span-3" : "lg:col-span-5"}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-base">Recent activity</CardTitle>
              <CardDescription>Last 5 transactions across your accounts.</CardDescription>
            </div>
            {!txUnavailable && recentTransactions.length > 0 && (
              <Link
                to="/transactions"
                className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                See all
              </Link>
            )}
          </CardHeader>
          <CardContent>
            {txQuery.isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between py-2">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-9 w-9 rounded-full" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                    <Skeleton className="h-4 w-24" />
                  </div>
                ))}
              </div>
            ) : txUnavailable ? (
              <div className="flex items-start gap-3 rounded-xl border border-dashed bg-muted/40 p-5 text-sm">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                <div>
                  <p className="font-semibold text-foreground">
                    Transaction history not available yet
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    The backend endpoint <code className="text-xs">GET /api/transactions</code>{" "}
                    returned 404. Once added, your recent transfers will appear here automatically.
                  </p>
                </div>
              </div>
            ) : txQuery.isError ? (
              <ErrorState
                title="Could not load recent activity"
                description={getErrorMessage(txQuery.error)}
                onRetry={() => txQuery.refetch()}
              />
            ) : recentTransactions.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="No transactions yet"
                description="When you send or receive money, your latest activity will show up here."
                className="py-8 border-0 bg-transparent"
              />
            ) : (
              <ul className="divide-y">
                {recentTransactions.map((tx) => {
                  const isCredit = tx.direction === "CREDIT";
                  const counterparty = isCredit ? tx.fromAccount : tx.toAccount;
                  return (
                    <li
                      key={tx._id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            isCredit
                              ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400"
                              : "bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400"
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-1 text-sm font-medium text-foreground">
                            <span>{isCredit ? "Received from" : "Sent to"}</span>
                            <ShortId
                              value={counterparty}
                              textClassName="text-sm font-medium"
                              successMessage="Account ID copied"
                            />
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDateTime(tx.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <MoneyText
                          amount={tx.amount}
                          direction={tx.direction}
                          className="text-sm font-semibold"
                        />
                        <StatusBadge
                          status={tx.status}
                          showIcon={false}
                          className="text-[10px] px-2 py-0"
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {chartTransactions.length > 0 && (
          <div className="lg:col-span-2">
            <CashflowChart transactions={chartTransactions} />
          </div>
        )}
      </div>
    </div>
  );
}
