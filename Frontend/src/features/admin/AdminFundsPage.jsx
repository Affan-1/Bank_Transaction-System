import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  Printer,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ShortId } from "@/components/common/ShortId";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { AccessDeniedView } from "@/routes/AdminRoute";
import { useAccountLookup } from "@/hooks/useAccounts";
import { useSeedInitialFunds } from "@/hooks/useTransactions";
import { useIdempotencyKey } from "@/hooks/useIdempotencyKey";
import { initialFundsSchema } from "@/lib/validators";
import { formatDateTime, formatMoney, shortId } from "@/lib/format";
import { getErrorMessage, isForbiddenError, isNotFoundError } from "@/lib/errors";

/**
 * System Admin page for crediting initial funds via POST /api/transactions/system/initial-funds.
 * Protected by AdminRoute on the client and independently enforced by the backend.
 */
export function AdminFundsPage() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [forbidden, setForbidden] = useState(false);
  const [serverError, setServerError] = useState("");
  const inFlightRef = useRef(false);

  const { idempotencyKey, ensureKey, rotateKey, clearKey } = useIdempotencyKey();
  const seedMutation = useSeedInitialFunds();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(initialFundsSchema),
    mode: "onBlur",
    defaultValues: { toAccount: "", amount: "" },
  });

  const watchedTo = watch("toAccount")?.trim() || "";
  const lookupQuery = useAccountLookup(watchedTo, {
    enabled: /^[a-fA-F0-9]{24}$/.test(watchedTo),
  });
  const recipient = lookupQuery.data || null;
  const lookupUnavailable = lookupQuery.isError && isNotFoundError(lookupQuery.error);

  if (forbidden) {
    return (
      <AccessDeniedView message="The server rejected this request (403 Forbidden). Only authorized system accounts can issue initial funds." />
    );
  }

  const onFormSubmit = (values) => {
    const cleanTo = values.toAccount.trim();
    const cleanAmount = values.amount.trim();

    const changed =
      !pendingValues ||
      pendingValues.toAccount !== cleanTo ||
      pendingValues.amount !== cleanAmount;

    if (changed) {
      rotateKey();
    } else {
      ensureKey();
    }

    setServerError("");
    setPendingValues({ toAccount: cleanTo, amount: cleanAmount });
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    if (!pendingValues || inFlightRef.current || seedMutation.isPending) return;
    inFlightRef.current = true;
    setServerError("");
    const activeKey = ensureKey();

    try {
      const data = await seedMutation.mutateAsync({
        toAccount: pendingValues.toAccount,
        amount: Number(pendingValues.amount),
        idempotencyKey: activeKey,
      });

      setConfirmOpen(false);
      setReceipt({
        transaction: data?.transaction || {},
        message: data?.message || "Initial funds credited successfully",
        toAccount: pendingValues.toAccount,
        amount: pendingValues.amount,
        idempotencyKey: activeKey,
      });
      clearKey();
      toast.success("Initial funds credited");
    } catch (error) {
      setConfirmOpen(false);
      if (isForbiddenError(error)) {
        setForbidden(true);
        return;
      }
      const msg = getErrorMessage(error, "Could not credit initial funds.");
      setServerError(msg);
      toast.error(msg);
    } finally {
      inFlightRef.current = false;
    }
  };

  const handleReset = () => {
    clearKey();
    setPendingValues(null);
    setReceipt(null);
    setServerError("");
    reset({ toAccount: "", amount: "" });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="System Funds"
        description="Credit initial PKR funds into a user's ledger account."
        className="no-print"
      />

      {/* Warning Banner */}
      <div
        role="alert"
        className="no-print flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
      >
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
        <div>
          <p className="font-semibold">
            System action: this creates money in a user account.
          </p>
          <p className="mt-0.5 text-xs opacity-90">
            Every issuance is recorded permanently in the ledger with its UUIDv7
            idempotency key. Verify the target account carefully before confirming.
          </p>
        </div>
      </div>

      {!receipt ? (
        <Card>
          <CardHeader>
            <CardTitle>Issue initial funds</CardTitle>
            <CardDescription>
              Uses <code>POST /api/transactions/system/initial-funds</code> with
              safe idempotency protection.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onFormSubmit)} noValidate className="space-y-5">
              {serverError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  {serverError}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="admin-to">Target account ID</Label>
                <Input
                  id="admin-to"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="24-character hex ObjectId"
                  className="font-mono text-sm"
                  aria-invalid={Boolean(errors.toAccount)}
                  {...register("toAccount")}
                />
                {errors.toAccount && (
                  <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {errors.toAccount.message}
                  </p>
                )}
              </div>

              {/* Recipient lookup preview */}
              {/^[a-fA-F0-9]{24}$/.test(watchedTo) && (
                <div className="rounded-xl border bg-muted/30 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Recipient preview
                  </div>
                  {lookupQuery.isLoading ? (
                    <p className="mt-1.5 text-muted-foreground">Looking up account...</p>
                  ) : lookupUnavailable ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-muted-foreground">
                      <Info className="h-3.5 w-3.5 text-amber-500" />
                      Account lookup endpoint not available yet (404).
                    </p>
                  ) : recipient ? (
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-foreground">
                          {recipient.ownerName || "Verified account"}
                        </p>
                        <p className="font-mono text-muted-foreground">
                          {recipient.currency || "PKR"}
                        </p>
                      </div>
                      <StatusBadge status={recipient.status || "ACTIVE"} />
                    </div>
                  ) : lookupQuery.isError ? (
                    <p className="mt-1.5 text-rose-600 dark:text-rose-400">
                      {getErrorMessage(lookupQuery.error)}
                    </p>
                  ) : null}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="admin-amount">Amount (PKR)</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                    Rs
                  </span>
                  <Input
                    id="admin-amount"
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    className="pl-10 text-base font-semibold tabular-nums"
                    aria-invalid={Boolean(errors.amount)}
                    {...register("amount")}
                  />
                </div>
                {errors.amount && (
                  <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {errors.amount.message}
                  </p>
                )}
              </div>

              {idempotencyKey && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/40 px-3.5 py-2.5 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1.5 shrink-0">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Idempotency key
                  </span>
                  <ShortId
                    value={idempotencyKey}
                    textClassName="text-[11px] text-muted-foreground"
                    successMessage="Idempotency key copied"
                  />
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={seedMutation.isPending}
              >
                {seedMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Review &amp; credit funds
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden shadow-elevated">
          <div className="bg-emerald-50 px-6 py-8 text-center dark:bg-emerald-950/40">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-card shadow-sm">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <StatusBadge status={receipt.transaction?.status || "COMPLETED"} className="mb-3" />
            <h2 className="font-display text-3xl font-bold tabular-nums">
              {formatMoney(receipt.transaction?.amount ?? receipt.amount)}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">{receipt.message}</p>
          </div>
          <CardContent className="p-6 space-y-5">
            <dl className="divide-y rounded-xl border text-sm">
              <div className="flex items-center justify-between gap-2 p-3.5">
                <dt className="text-muted-foreground">Transaction ID</dt>
                <dd className="text-xs font-medium">
                  <ShortId
                    value={receipt.transaction?._id}
                    textClassName="text-xs font-medium"
                    successMessage="Transaction ID copied"
                  />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 p-3.5">
                <dt className="text-muted-foreground">Credited account</dt>
                <dd className="text-xs">
                  <ShortId
                    value={receipt.toAccount}
                    textClassName="text-xs"
                    successMessage="Account ID copied"
                  />
                </dd>
              </div>
              <div className="flex items-center justify-between p-3.5">
                <dt className="text-muted-foreground">Issued at</dt>
                <dd className="text-xs font-medium">
                  {formatDateTime(receipt.transaction?.createdAt || new Date())}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 p-3.5 bg-muted/20">
                <dt className="text-muted-foreground">Idempotency key</dt>
                <dd className="text-[11px] text-muted-foreground">
                  <ShortId
                    value={receipt.idempotencyKey}
                    textClassName="text-[11px] text-muted-foreground"
                    successMessage="Idempotency key copied"
                  />
                </dd>
              </div>
            </dl>
            <div className="no-print flex flex-wrap gap-2.5">
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print receipt
              </Button>
              <Button onClick={handleReset}>Issue another</Button>
              <Button variant="ghost" asChild className="ml-auto">
                <Link to="/dashboard">Back to dashboard</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {pendingValues && (
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title={`Credit ${formatMoney(pendingValues.amount)} to ${
            recipient?.ownerName || shortId(pendingValues.toAccount)
          }?`}
          description="This system action permanently creates money in the target account."
          confirmLabel="Confirm & credit funds"
          confirmVariant="default"
          onConfirm={handleConfirm}
          isLoading={seedMutation.isPending}
        >
          <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/50 p-3 text-xs">
            <span className="text-muted-foreground">Target</span>
            <ShortId
              value={pendingValues.toAccount}
              textClassName="text-xs font-medium"
              successMessage="Account ID copied"
            />
          </div>
        </ConfirmDialog>
      )}
    </div>
  );
}
