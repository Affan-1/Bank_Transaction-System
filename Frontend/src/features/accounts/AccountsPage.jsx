import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Plus,
  Loader2,
  Wallet,
  Send,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ShortId } from "@/components/common/ShortId";
import { MoneyText } from "@/components/common/MoneyText";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { useAccounts, useCreateAccount } from "@/hooks/useAccounts";
import { useBalances } from "@/hooks/useBalances";
import { useTransactions } from "@/hooks/useTransactions";
import { formatDate, formatDateTime, formatMoney, shortId } from "@/lib/format";
import { getErrorMessage, isNotFoundError } from "@/lib/errors";

/**
 * Accounts list page with responsive table/cards and slide-over details drawer.
 */
export function AccountsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedAccount, setSelectedAccount] = useState(null);

  const { accounts, isLoading, isError, error, refetch } = useAccounts();
  const createAccountMutation = useCreateAccount();
  const { balanceMap, queries: balanceQueries } = useBalances(accounts);

  // Sync drawer from URL ?selected=...
  useEffect(() => {
    const selectedId = searchParams.get("selected");
    if (selectedId && accounts.length) {
      const found = accounts.find((a) => a._id === selectedId);
      if (found) setSelectedAccount(found);
    }
  }, [searchParams, accounts]);

  const accountTxQuery = useTransactions(
    { accountId: selectedAccount?._id, page: 1, limit: 5 },
    { enabled: Boolean(selectedAccount?._id) }
  );

  const openDetails = (account) => {
    setSelectedAccount(account);
    setSearchParams({ selected: account._id }, { replace: true });
  };

  const closeDetails = (open) => {
    if (!open) {
      setSelectedAccount(null);
      setSearchParams({}, { replace: true });
    }
  };

  const handleCreateAccount = async () => {
    try {
      const result = await createAccountMutation.mutateAsync();
      toast.success(
        result?.account?._id
          ? `Account ${shortId(result.account._id)} created`
          : "New account created"
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not create a new account."));
    }
  };

  const selectedBalance = selectedAccount ? balanceMap[selectedAccount._id] : undefined;
  const txUnavailable = accountTxQuery.isError && isNotFoundError(accountTxQuery.error);
  const accountTransactions = Array.isArray(accountTxQuery.data?.transactions)
    ? accountTxQuery.data.transactions
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts"
        description="View all of your Ledgerly PKR accounts, statuses, and ledger balances."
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
            Create new account
          </Button>
        }
      />

      {isLoading ? (
        <Card>
          <CardContent className="p-6 space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <ErrorState
          title="Could not load accounts"
          description={getErrorMessage(error)}
          onRetry={refetch}
        />
      ) : accounts.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No accounts yet"
          description="Create your first PKR account to manage balances and transfers."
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
        <>
          {/* Desktop Table */}
          <Card className="hidden md:block overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Currency</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account, idx) => {
                  const bQuery = balanceQueries[idx];
                  const balance = balanceMap[account._id];

                  return (
                    <TableRow
                      key={account._id}
                      className="cursor-pointer"
                      onClick={() => openDetails(account)}
                    >
                      <TableCell>
                        <ShortId
                          value={account._id}
                          textClassName="font-medium text-foreground"
                          successMessage="Account ID copied"
                        />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={account.status} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {account.currency || "PKR"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(account.createdAt)}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {bQuery?.isLoading ? (
                          <Skeleton className="ml-auto h-5 w-24" />
                        ) : bQuery?.isError ? (
                          <span className="text-xs text-rose-600 dark:text-rose-400">
                            Error
                          </span>
                        ) : (
                          formatMoney(balance, account.currency)
                        )}
                      </TableCell>
                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDetails(account)}
                        >
                          Details
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>

          {/* Mobile Cards */}
          <div className="grid gap-3 md:hidden">
            {accounts.map((account, idx) => {
              const bQuery = balanceQueries[idx];
              const balance = balanceMap[account._id];

              return (
                <Card
                  key={account._id}
                  className="cursor-pointer transition-colors hover:bg-muted/30"
                  onClick={() => openDetails(account)}
                >
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <ShortId
                          value={account._id}
                          textClassName="text-sm font-semibold"
                          successMessage="Account ID copied"
                        />
                        <p className="text-xs text-muted-foreground">
                          {account.currency || "PKR"} · Opened {formatDate(account.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={account.status} />
                    </div>
                    <div className="flex items-center justify-between border-t pt-3">
                      {bQuery?.isLoading ? (
                        <Skeleton className="h-6 w-28" />
                      ) : (
                        <span className="font-display text-lg font-bold tabular-nums">
                          {formatMoney(balance, account.currency)}
                        </span>
                      )}
                      <span className="inline-flex items-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        Details
                        <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* Account Details Sheet */}
      <Sheet open={Boolean(selectedAccount)} onOpenChange={closeDetails}>
        <SheetContent side="right" className="overflow-y-auto">
          {selectedAccount && (
            <div className="space-y-6">
              <SheetHeader>
                <div className="flex items-center gap-2.5">
                  <SheetTitle>Account details</SheetTitle>
                  <StatusBadge status={selectedAccount.status} />
                </div>
                <SheetDescription>
                  Verified ledger metadata and recent transactions for this account.
                </SheetDescription>
              </SheetHeader>

              <div className="rounded-2xl bg-navy p-5 text-white">
                <p className="text-xs uppercase tracking-wider text-slate-300">
                  Available balance
                </p>
                <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">
                  {selectedBalance !== undefined
                    ? formatMoney(selectedBalance, selectedAccount.currency)
                    : "—"}
                </p>
                <div className="mt-4">
                  <Button
                    asChild
                    size="sm"
                    disabled={selectedAccount.status !== "ACTIVE"}
                    className="bg-emerald-500 text-navy-dark hover:bg-emerald-400"
                  >
                    <Link
                      to={`/send?from=${encodeURIComponent(selectedAccount._id)}`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send from this account
                    </Link>
                  </Button>
                </div>
              </div>

              <dl className="space-y-3 rounded-xl border p-4 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Account ID</dt>
                  <dd className="mt-1">
                    <ShortId
                      value={selectedAccount._id}
                      textClassName="text-xs font-medium text-foreground"
                      successMessage="Account ID copied"
                    />
                  </dd>
                </div>
                <div className="grid grid-cols-2 gap-3 border-t pt-3">
                  <div>
                    <dt className="text-xs text-muted-foreground">Currency</dt>
                    <dd className="mt-0.5 font-medium">
                      {selectedAccount.currency || "PKR"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Status</dt>
                    <dd className="mt-0.5 font-medium">{selectedAccount.status}</dd>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 border-t pt-3">
                  <div>
                    <dt className="text-xs text-muted-foreground">Created</dt>
                    <dd className="mt-0.5 text-xs">
                      {formatDateTime(selectedAccount.createdAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Last updated</dt>
                    <dd className="mt-0.5 text-xs">
                      {formatDateTime(selectedAccount.updatedAt)}
                    </dd>
                  </div>
                </div>
              </dl>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold">
                    Recent transactions
                  </h3>
                  {!txUnavailable && accountTransactions.length > 0 && (
                    <Link
                      to={`/transactions?accountId=${encodeURIComponent(
                        selectedAccount._id
                      )}`}
                      className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      View all
                    </Link>
                  )}
                </div>

                {accountTxQuery.isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : txUnavailable ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-dashed bg-muted/40 p-4 text-xs text-muted-foreground">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Per-account transaction history is not available yet (
                      <code>GET /api/transactions</code> returned 404).
                    </span>
                  </div>
                ) : accountTxQuery.isError ? (
                  <ErrorState
                    title="Unable to load history"
                    description={getErrorMessage(accountTxQuery.error)}
                    onRetry={() => accountTxQuery.refetch()}
                  />
                ) : accountTransactions.length === 0 ? (
                  <p className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
                    No transactions recorded for this account yet.
                  </p>
                ) : (
                  <ul className="divide-y rounded-xl border">
                    {accountTransactions.map((tx) => {
                      const isCredit = tx.direction === "CREDIT";
                      return (
                        <li
                          key={tx._id}
                          className="flex items-center justify-between gap-2 p-3"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {isCredit ? (
                              <ArrowDownLeft className="h-4 w-4 shrink-0 text-emerald-600" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4 shrink-0 text-rose-600" />
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-xs font-medium">
                                <ShortId
                                  value={isCredit ? tx.fromAccount : tx.toAccount}
                                  textClassName="text-xs font-medium"
                                  successMessage="Account ID copied"
                                />
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                {formatDate(tx.createdAt)}
                              </p>
                            </div>
                          </div>
                          <MoneyText
                            amount={tx.amount}
                            direction={tx.direction}
                            className="text-xs font-semibold"
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
