import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FilterX,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { MoneyText } from "@/components/common/MoneyText";
import { ShortId } from "@/components/common/ShortId";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { useAccounts } from "@/hooks/useAccounts";
import { useTransactions } from "@/hooks/useTransactions";
import { csvEscape, formatDate, formatDateTime, safeDate, shortId } from "@/lib/format";
import { getErrorMessage, isNotFoundError } from "@/lib/errors";

const PAGE_SIZE = 10;

/**
 * Paginated, filterable Transactions page with CSV export, row details drawer,
 * and mobile-friendly card layout.
 */
export function TransactionsPage() {
  const [searchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [accountFilter, setAccountFilter] = useState(
    searchParams.get("accountId") || "ALL"
  );
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedTx, setSelectedTx] = useState(null);

  const { accounts } = useAccounts();
  const txQuery = useTransactions({
    page,
    limit: PAGE_SIZE,
    accountId: accountFilter,
    status: statusFilter,
  });

  const unavailable = txQuery.isError && isNotFoundError(txQuery.error);
  const rawTransactions = useMemo(
    () => (Array.isArray(txQuery.data?.transactions) ? txQuery.data.transactions : []),
    [txQuery.data?.transactions]
  );

  // Client-side date range filtering on visible page rows
  const transactions = useMemo(() => {
    if (!fromDate && !toDate) return rawTransactions;
    const start = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
    const end = toDate ? new Date(`${toDate}T23:59:59.999`) : null;

    return rawTransactions.filter((tx) => {
      const d = safeDate(tx.createdAt);
      if (!d) return false;
      if (start && d < start) return false;
      if (end && d > end) return false;
      return true;
    });
  }, [rawTransactions, fromDate, toDate]);

  const currentPage = txQuery.data?.page || page;
  const totalPages = Math.max(1, txQuery.data?.totalPages || 1);
  const totalCount = txQuery.data?.total ?? transactions.length;

  const hasActiveFilters =
    accountFilter !== "ALL" || statusFilter !== "ALL" || Boolean(fromDate) || Boolean(toDate);

  const resetFilters = () => {
    setAccountFilter("ALL");
    setStatusFilter("ALL");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const handleExportCsv = () => {
    if (!transactions.length) {
      toast.info("No visible transactions to export.");
      return;
    }
    const headers = [
      "Transaction ID",
      "Date",
      "Direction",
      "From Account",
      "To Account",
      "Amount (PKR)",
      "Status",
      "Idempotency Key",
    ];
    const rows = transactions.map((tx) => [
      tx._id,
      tx.createdAt,
      tx.direction,
      tx.fromAccount,
      tx.toAccount,
      tx.amount,
      tx.status,
      tx.idempotencyKey,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map(csvEscape).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ledgerly-transactions-page-${currentPage}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("CSV exported");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description="Browse, filter, inspect, and export your double-entry ledger history."
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={!transactions.length || unavailable}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        }
      />

      {/* Filters */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="filter-account" className="text-xs">
                Account
              </Label>
              <Select
                value={accountFilter}
                onValueChange={(val) => {
                  setAccountFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger id="filter-account">
                  <SelectValue placeholder="All accounts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All accounts</SelectItem>
                  {accounts.map((acc) => (
                    <SelectItem key={acc._id} value={acc._id}>
                      <span className="font-mono text-xs">{shortId(acc._id)}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-status" className="text-xs">
                Status
              </Label>
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger id="filter-status">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All statuses</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="FAILED">Failed</SelectItem>
                  <SelectItem value="REVERSED">Reversed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-from" className="text-xs">
                From date
              </Label>
              <Input
                id="filter-from"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-to" className="text-xs">
                To date
              </Label>
              <Input
                id="filter-to"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>

          {hasActiveFilters && (
            <div className="mt-3 flex justify-end">
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <FilterX className="h-3.5 w-3.5" />
                Clear filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Content */}
      {txQuery.isLoading ? (
        <Card>
          <CardContent className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : unavailable ? (
        <EmptyState
          icon={Clock}
          title="Transaction history not available yet"
          description="The backend endpoint GET /api/transactions returned 404. Once added by the backend team, your full paginated ledger will appear here."
        />
      ) : txQuery.isError ? (
        <ErrorState
          title="Could not load transactions"
          description={getErrorMessage(txQuery.error)}
          onRetry={() => txQuery.refetch()}
        />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No matching transactions"
          description={
            hasActiveFilters
              ? "Try adjusting or clearing your filters to see more results."
              : "Transactions will appear here once you send or receive money."
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Reset filters
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden md:block overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Direction</TableHead>
                  <TableHead>Counterparty</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx) => {
                  const isCredit = tx.direction === "CREDIT";
                  const counterparty = isCredit ? tx.fromAccount : tx.toAccount;
                  return (
                    <TableRow
                      key={tx._id}
                      className="cursor-pointer"
                      onClick={() => setSelectedTx(tx)}
                    >
                      <TableCell className="text-muted-foreground whitespace-nowrap">
                        {formatDateTime(tx.createdAt)}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                          {isCredit ? (
                            <>
                              <ArrowDownLeft className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                              Money in
                            </>
                          ) : (
                            <>
                              <ArrowUpRight className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                              Money out
                            </>
                          )}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs">
                        <ShortId
                          value={counterparty}
                          textClassName="text-xs"
                          successMessage="Account ID copied"
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <MoneyText
                          amount={tx.amount}
                          direction={tx.direction}
                          className="font-semibold"
                        />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={tx.status} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>

          {/* Mobile Card List */}
          <div className="grid gap-3 md:hidden">
            {transactions.map((tx) => {
              const isCredit = tx.direction === "CREDIT";
              const counterparty = isCredit ? tx.fromAccount : tx.toAccount;
              return (
                <Card
                  key={tx._id}
                  className="cursor-pointer transition-colors hover:bg-muted/30"
                  onClick={() => setSelectedTx(tx)}
                >
                  <CardContent className="p-4 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          isCredit
                            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400"
                            : "bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400"
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold">
                          <ShortId
                            value={counterparty}
                            textClassName="text-xs font-semibold"
                            successMessage="Account ID copied"
                          />
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {formatDate(tx.createdAt)}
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
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-xs text-muted-foreground">
              Showing page <span className="font-semibold text-foreground">{currentPage}</span>{" "}
              of <span className="font-semibold text-foreground">{totalPages}</span>{" "}
              ({totalCount} total)
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1 || txQuery.isFetching}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages || txQuery.isFetching}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      {/* Transaction Details Drawer */}
      <Sheet open={Boolean(selectedTx)} onOpenChange={(open) => !open && setSelectedTx(null)}>
        <SheetContent side="right" className="overflow-y-auto">
          {selectedTx && (
            <div className="space-y-6">
              <SheetHeader>
                <div className="flex items-center gap-2.5">
                  <SheetTitle>Transaction details</SheetTitle>
                  <StatusBadge status={selectedTx.status} />
                </div>
                <SheetDescription>
                  Complete immutable record from the Ledgerly backend.
                </SheetDescription>
              </SheetHeader>

              <div className="rounded-2xl border bg-muted/30 p-5 text-center">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  {selectedTx.direction === "CREDIT" ? "Money in" : "Money out"}
                </p>
                <p className="mt-1 font-display text-3xl font-bold">
                  <MoneyText
                    amount={selectedTx.amount}
                    direction={selectedTx.direction}
                  />
                </p>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {formatDateTime(selectedTx.createdAt)}
                </p>
              </div>

              <dl className="divide-y rounded-xl border text-sm">
                {[
                  { label: "Transaction ID", value: selectedTx._id, mono: true, copy: true },
                  { label: "From account", value: selectedTx.fromAccount, mono: true, copy: true },
                  { label: "To account", value: selectedTx.toAccount, mono: true, copy: true },
                  { label: "Direction", value: selectedTx.direction },
                  { label: "Status", value: selectedTx.status },
                  { label: "Idempotency key", value: selectedTx.idempotencyKey, mono: true, copy: true },
                ].map((row) => (
                  <div key={row.label} className="p-3.5 space-y-1">
                    <dt className="text-xs text-muted-foreground">{row.label}</dt>
                    <dd className="text-xs font-medium text-foreground">
                      {row.copy ? (
                        <ShortId
                          value={row.value}
                          full
                          textClassName="text-xs font-medium text-foreground"
                          successMessage={`${row.label} copied`}
                        />
                      ) : (
                        <span className={row.mono ? "font-mono break-all" : ""}>
                          {row.value || "—"}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
