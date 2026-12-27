import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Printer,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/common/PageHeader";
import { Stepper } from "@/components/common/Stepper";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ShortId } from "@/components/common/ShortId";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { useAccounts, useAccountLookup } from "@/hooks/useAccounts";
import { useBalances } from "@/hooks/useBalances";
import { useIdempotencyKey } from "@/hooks/useIdempotencyKey";
import { useSendMoney, useTransactions } from "@/hooks/useTransactions";
import { sendMoneySchema } from "@/lib/validators";
import { formatDateTime, formatMoney, shortId } from "@/lib/format";
import { getErrorMessage, isNotFoundError } from "@/lib/errors";

const STEPS = [
  { id: 1, label: "Details" },
  { id: 2, label: "Review" },
  { id: 3, label: "Result" },
];

/**
 * 3-step Send Money transfer flow with strict UUIDv7 idempotency handling.
 */
export function SendMoneyPage() {
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resultState, setResultState] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const inFlightRef = useRef(false);

  const { accounts, isLoading: accountsLoading, isError: accountsError, error: accountsErrObj, refetch: refetchAccounts } = useAccounts();
  const activeAccounts = useMemo(
    () => accounts.filter((a) => a.status === "ACTIVE"),
    [accounts]
  );
  const { balanceMap, isLoading: balancesLoading } = useBalances(accounts);
  const { idempotencyKey, ensureKey, rotateKey, clearKey } = useIdempotencyKey();
  const sendMutation = useSendMoney();

  // Used only when a payment returns PENDING ("Transaction is still processing")
  const pendingCheckQuery = useTransactions(
    { page: 1, limit: 10 },
    { enabled: false }
  );

  const defaultFrom = useMemo(() => {
    const param = searchParams.get("from");
    if (param && activeAccounts.some((a) => a._id === param)) return param;
    return activeAccounts[0]?._id || "";
  }, [searchParams, activeAccounts]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(sendMoneySchema),
    mode: "onBlur",
    defaultValues: {
      fromAccount: defaultFrom,
      toAccount: "",
      amount: "",
      note: "",
    },
  });

  // Populate default source account once accounts finish loading
  const fromAccountValue = watch("fromAccount");
  const amountValue = watch("amount");

  useEffect(() => {
    if (!fromAccountValue && defaultFrom) {
      setValue("fromAccount", defaultFrom, { shouldValidate: false });
    }
  }, [defaultFrom, fromAccountValue, setValue]);

  const selectedSource = accounts.find((a) => a._id === fromAccountValue);
  const sourceBalance = selectedSource ? balanceMap[selectedSource._id] : undefined;
  const parsedAmount = Number(amountValue);
  const hasValidAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const remainingBalance =
    typeof sourceBalance === "number" && hasValidAmount
      ? sourceBalance - parsedAmount
      : sourceBalance;
  const exceedsBalance =
    typeof sourceBalance === "number" && hasValidAmount && parsedAmount > sourceBalance;

  // Lookup recipient during Review step (step 2)
  const lookupQuery = useAccountLookup(draft?.toAccount, {
    enabled: step === 2 && Boolean(draft?.toAccount),
  });

  const lookupUnavailable =
    lookupQuery.isError && isNotFoundError(lookupQuery.error);
  const recipient = lookupQuery.data || null;

  // Safety checks blocking transfer on Review step
  const reviewBlockReason = useMemo(() => {
    if (!draft) return "";
    if (draft.fromAccount === draft.toAccount) {
      return "You cannot transfer money to the same account you are sending from.";
    }
    const src = accounts.find((a) => a._id === draft.fromAccount);
    if (src && src.status !== "ACTIVE") {
      return `Your selected source account is ${src.status}. Only ACTIVE accounts can send money.`;
    }
    if (recipient) {
      if (recipient.status && recipient.status !== "ACTIVE") {
        return `Recipient account is ${recipient.status}. Only ACTIVE accounts can receive money.`;
      }
      if (
        src?.currency &&
        recipient.currency &&
        src.currency !== recipient.currency
      ) {
        return `Currency mismatch: source is ${src.currency} but recipient is ${recipient.currency}.`;
      }
    }
    return "";
  }, [draft, accounts, recipient]);

  const handleDetailsSubmit = (values) => {
    const cleanFrom = values.fromAccount.trim();
    const cleanTo = values.toAccount.trim();
    const cleanAmount = values.amount.trim();

    if (cleanFrom === cleanTo) {
      toast.error("Recipient account must be different from the source account.");
      return;
    }

    const srcBalance = balanceMap[cleanFrom];
    if (typeof srcBalance === "number" && Number(cleanAmount) > srcBalance) {
      toast.error("Amount exceeds the available balance of the selected account.");
      return;
    }

    // Rotate idempotency key ONLY if form values changed from the prior draft
    const changed =
      !draft ||
      draft.fromAccount !== cleanFrom ||
      draft.toAccount !== cleanTo ||
      draft.amount !== cleanAmount;

    if (changed) {
      rotateKey();
    } else {
      ensureKey();
    }

    setSubmitError("");
    setDraft({
      fromAccount: cleanFrom,
      toAccount: cleanTo,
      amount: cleanAmount,
      note: (values.note || "").trim(),
    });
    setStep(2);
  };

  const handleEditDetails = () => {
    setSubmitError("");
    setStep(1);
  };

  const handleConfirmTransfer = async () => {
    if (!draft || inFlightRef.current || sendMutation.isPending) return;
    inFlightRef.current = true;
    setSubmitError("");

    const activeKey = ensureKey();

    try {
      const data = await sendMutation.mutateAsync({
        fromAccount: draft.fromAccount,
        toAccount: draft.toAccount,
        amount: Number(draft.amount),
        idempotencyKey: activeKey,
      });

      const serverMessage = String(data?.message || "");
      const tx = data?.transaction || {};
      const lowerMsg = serverMessage.toLowerCase();

      setConfirmOpen(false);

      if (lowerMsg.includes("still processing")) {
        setResultState({
          outcome: "PENDING",
          message: serverMessage,
          note: "Your transfer is currently processing. You can safely check its status below without resending.",
          transaction: tx,
          idempotencyKey: activeKey,
          draft,
        });
        toast.info("Transaction is still processing");
      } else if (lowerMsg.includes("already proceed") || lowerMsg.includes("already processed")) {
        setResultState({
          outcome: "COMPLETED",
          alreadyProcessed: true,
          message: serverMessage,
          note: "This payment was already processed.",
          transaction: tx,
          idempotencyKey: activeKey,
          draft,
        });
        toast.success("This payment was already processed");
        // Rotate key only after a finalized successful result
        clearKey();
      } else {
        setResultState({
          outcome: "COMPLETED",
          message: serverMessage || "Transaction completed successfully",
          transaction: tx,
          idempotencyKey: activeKey,
          draft,
        });
        toast.success("Transfer completed successfully");
        clearKey();
      }

      setStep(3);
    } catch (error) {
      setConfirmOpen(false);
      // Keep the EXACT SAME idempotencyKey so "Try again" is always safe
      const msg = getErrorMessage(
        error,
        "Transfer failed. You can safely try again with the same key."
      );
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      inFlightRef.current = false;
    }
  };

  const handleCheckPendingStatus = async () => {
    const { data, isError, error } = await pendingCheckQuery.refetch();
    if (isError) {
      toast.error(
        isNotFoundError(error)
          ? "Transaction status endpoint is not available yet."
          : getErrorMessage(error)
      );
      return;
    }
    const list = Array.isArray(data?.transactions) ? data.transactions : [];
    const match = list.find(
      (item) =>
        item.idempotencyKey === resultState?.idempotencyKey ||
        (resultState?.transaction?._id && item._id === resultState.transaction._id)
    );
    if (match) {
      setResultState((prev) => ({
        ...prev,
        outcome: match.status,
        transaction: match,
        note:
          match.status === "COMPLETED"
            ? "Confirmed complete on the ledger."
            : prev?.note,
      }));
      if (match.status === "COMPLETED") {
        clearKey();
        toast.success("Transfer confirmed complete!");
      } else {
        toast.info(`Current status: ${match.status}`);
      }
    } else {
      toast.info("Still awaiting final ledger confirmation.");
    }
  };

  const handleSendAnother = () => {
    clearKey();
    setDraft(null);
    setResultState(null);
    setSubmitError("");
    reset({
      fromAccount: defaultFrom,
      toAccount: "",
      amount: "",
      note: "",
    });
    setStep(1);
  };

  const recipientDisplayName =
    recipient?.ownerName || `Account ${shortId(draft?.toAccount)}`;

  if (accountsLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Send Money"
          description="Transfer PKR securely with idempotency protection."
        />
        <Card>
          <CardContent className="p-6 space-y-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-11 w-40" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (accountsError) {
    return (
      <div className="space-y-6">
        <PageHeader title="Send Money" />
        <ErrorState
          title="Could not load your accounts"
          description={getErrorMessage(accountsErrObj)}
          onRetry={refetchAccounts}
        />
      </div>
    );
  }

  if (activeAccounts.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Send Money"
          description="Transfer PKR securely with idempotency protection."
        />
        <EmptyState
          icon={Wallet}
          title="No active accounts available"
          description="You need at least one ACTIVE PKR account before you can send money."
          action={
            <Button asChild>
              <Link to="/dashboard">Go to Dashboard</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Send Money"
        description="Double-entry PKR transfer protected with a unique UUIDv7 idempotency key."
        className="no-print"
      />

      <Card className="no-print">
        <CardContent className="p-5">
          <Stepper steps={STEPS} currentStep={step} />
        </CardContent>
      </Card>

      {/* STEP 1: DETAILS */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Transfer details</CardTitle>
            <CardDescription>
              Choose your source account, enter the recipient ObjectId, and specify the amount.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit(handleDetailsSubmit)}
              noValidate
              className="space-y-5"
            >
              {/* Source Account */}
              <div className="space-y-2">
                <Label htmlFor="send-from">From account</Label>
                <Select
                  value={fromAccountValue}
                  onValueChange={(val) =>
                    setValue("fromAccount", val, { shouldValidate: true })
                  }
                >
                  <SelectTrigger id="send-from" aria-invalid={Boolean(errors.fromAccount)}>
                    <SelectValue placeholder="Select an active account" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeAccounts.map((acc) => {
                      const bal = balanceMap[acc._id];
                      return (
                        <SelectItem key={acc._id} value={acc._id}>
                          <span className="flex items-center justify-between gap-4">
                            <span className="font-mono text-xs font-medium">
                              {shortId(acc._id)}
                            </span>
                            <span className="tabular-nums text-muted-foreground">
                              {typeof bal === "number"
                                ? formatMoney(bal, acc.currency)
                                : balancesLoading
                                  ? "Loading..."
                                  : "—"}
                            </span>
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                {errors.fromAccount && (
                  <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {errors.fromAccount.message}
                  </p>
                )}
                {typeof sourceBalance === "number" && (
                  <p className="text-xs text-muted-foreground">
                    Available balance:{" "}
                    <span className="font-semibold tabular-nums text-foreground">
                      {formatMoney(sourceBalance, selectedSource?.currency)}
                    </span>
                  </p>
                )}
              </div>

              {/* Recipient Account ID */}
              <div className="space-y-2">
                <Label htmlFor="send-to">Recipient account ID</Label>
                <Input
                  id="send-to"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="24-character hex account ID (e.g. 676f...)"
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

              {/* Amount */}
              <div className="space-y-2">
                <Label htmlFor="send-amount">Amount (PKR)</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                    Rs
                  </span>
                  <Input
                    id="send-amount"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0.00"
                    className="pl-10 text-base font-semibold tabular-nums"
                    aria-invalid={Boolean(errors.amount || exceedsBalance)}
                    {...register("amount")}
                  />
                </div>
                {errors.amount && (
                  <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {errors.amount.message}
                  </p>
                )}
                {exceedsBalance && !errors.amount && (
                  <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    Insufficient balance. Current balance is{" "}
                    {formatMoney(sourceBalance, selectedSource?.currency)}.
                  </p>
                )}
                {typeof remainingBalance === "number" && hasValidAmount && !exceedsBalance && (
                  <p className="text-xs text-muted-foreground">
                    Remaining balance after transfer:{" "}
                    <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatMoney(remainingBalance, selectedSource?.currency)}
                    </span>
                  </p>
                )}
              </div>

              {/* Optional UI-only Note */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="send-note">Reference note (optional)</Label>
                  <span className="text-[11px] text-muted-foreground">
                    Shown on receipt only
                  </span>
                </div>
                <Input
                  id="send-note"
                  type="text"
                  maxLength={120}
                  placeholder="e.g. Monthly rent, dinner split"
                  {...register("note")}
                />
                {errors.note && (
                  <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {errors.note.message}
                  </p>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" size="lg" disabled={exceedsBalance}>
                  Continue to review
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* STEP 2: REVIEW */}
      {step === 2 && draft && (
        <Card>
          <CardHeader>
            <CardTitle>Review your transfer</CardTitle>
            <CardDescription>
              Verify the recipient details before confirming. Every retry uses the
              same idempotency key.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Recipient Lookup Card */}
            <div className="rounded-xl border bg-muted/30 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Recipient verification
              </div>
              {lookupQuery.isLoading ? (
                <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Looking up recipient account...
                </div>
              ) : lookupUnavailable ? (
                <div className="mt-2.5 flex items-start gap-2 text-xs text-muted-foreground">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <span>
                    Recipient lookup is not available yet (
                    <code>GET /api/account/lookup</code> returned 404). Please
                    double-check the account ID carefully before confirming.
                  </span>
                </div>
              ) : lookupQuery.isError ? (
                <div className="mt-2.5 flex items-start gap-2 text-xs text-rose-600 dark:text-rose-400">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{getErrorMessage(lookupQuery.error)}</span>
                </div>
              ) : recipient ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-semibold text-foreground">
                      {recipient.ownerName || "Verified account holder"}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <ShortId
                        value={recipient.accountId || draft.toAccount}
                        textClassName="text-xs text-muted-foreground"
                        successMessage="Account ID copied"
                      />
                      <span>· {recipient.currency || "PKR"}</span>
                    </div>
                  </div>
                  <StatusBadge status={recipient.status || "ACTIVE"} />
                </div>
              ) : null}
            </div>

            {/* Summary */}
            <dl className="divide-y rounded-xl border text-sm">
              <div className="flex items-center justify-between p-4">
                <dt className="text-muted-foreground">Amount</dt>
                <dd className="font-display text-xl font-bold tabular-nums text-foreground">
                  {formatMoney(draft.amount, selectedSource?.currency || "PKR")}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 p-4">
                <dt className="text-muted-foreground">From account</dt>
                <dd className="text-xs font-medium text-foreground">
                  <ShortId
                    value={draft.fromAccount}
                    textClassName="text-xs font-medium text-foreground"
                    successMessage="Account ID copied"
                  />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 p-4">
                <dt className="text-muted-foreground">To account</dt>
                <dd className="text-xs font-medium text-foreground">
                  <ShortId
                    value={draft.toAccount}
                    textClassName="text-xs font-medium text-foreground"
                    successMessage="Account ID copied"
                  />
                </dd>
              </div>
              {draft.note && (
                <div className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-muted-foreground">Note (local)</dt>
                  <dd className="text-foreground">{draft.note}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 p-4 bg-muted/20">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Idempotency key
                </dt>
                <dd className="text-[11px] text-muted-foreground">
                  <ShortId
                    value={idempotencyKey}
                    textClassName="text-[11px] text-muted-foreground"
                    successMessage="Idempotency key copied"
                  />
                </dd>
              </div>
            </dl>

            {reviewBlockReason && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{reviewBlockReason}</span>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                aria-live="assertive"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="space-y-1">
                  <p className="font-semibold">Transfer could not be completed</p>
                  <p>{submitError}</p>
                  <p className="text-xs opacity-80">
                    Retrying will safely reuse the same idempotency key so you are
                    never charged twice.
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleEditDetails}
                disabled={sendMutation.isPending}
              >
                <ArrowLeft className="h-4 w-4" />
                Edit details
              </Button>
              <Button
                type="button"
                size="lg"
                disabled={Boolean(reviewBlockReason) || sendMutation.isPending}
                onClick={() => setConfirmOpen(true)}
              >
                {sendMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {submitError ? "Try again" : "Confirm & send"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Confirmation Modal */}
      {draft && (
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title={`Send ${formatMoney(draft.amount)} to ${recipientDisplayName}?`}
          description="Please confirm you recognize this recipient. Double-entry transfers cannot be undone once settled."
          confirmLabel={`Send ${formatMoney(draft.amount)}`}
          onConfirm={handleConfirmTransfer}
          isLoading={sendMutation.isPending}
        >
          <div className="rounded-xl bg-muted/50 p-3.5 text-xs space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">From</span>
              <ShortId
                value={draft.fromAccount}
                textClassName="text-xs font-medium"
                successMessage="Account ID copied"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">To</span>
              <ShortId
                value={draft.toAccount}
                textClassName="text-xs font-medium"
                successMessage="Account ID copied"
              />
            </div>
          </div>
        </ConfirmDialog>
      )}

      {/* STEP 3: RECEIPT / RESULT */}
      {step === 3 && resultState && (
        <Card className="overflow-hidden shadow-elevated">
          <div
            className={`px-6 py-8 text-center ${
              resultState.outcome === "COMPLETED"
                ? "bg-emerald-50 dark:bg-emerald-950/40"
                : resultState.outcome === "PENDING"
                  ? "bg-amber-50 dark:bg-amber-950/40"
                  : "bg-rose-50 dark:bg-rose-950/40"
            }`}
          >
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-card shadow-sm">
              {resultState.outcome === "COMPLETED" ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              ) : resultState.outcome === "PENDING" ? (
                <Clock className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              ) : (
                <AlertCircle className="h-6 w-6 text-rose-600 dark:text-rose-400" />
              )}
            </div>
            <StatusBadge status={resultState.outcome} className="mb-3" />
            <h2 className="font-display text-3xl font-bold tabular-nums text-foreground">
              {formatMoney(
                resultState.transaction?.amount ?? resultState.draft.amount
              )}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {resultState.note || resultState.message}
            </p>
          </div>

          <CardContent className="p-6 space-y-5">
            <dl className="divide-y rounded-xl border text-sm">
              <div className="flex items-center justify-between gap-2 p-3.5">
                <dt className="text-muted-foreground">Transaction ID</dt>
                <dd className="text-xs font-medium">
                  <ShortId
                    value={resultState.transaction?._id}
                    fallback="Pending assignment"
                    textClassName="text-xs font-medium"
                    successMessage="Transaction ID copied"
                  />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 p-3.5">
                <dt className="text-muted-foreground">From account</dt>
                <dd className="text-xs">
                  <ShortId
                    value={
                      resultState.transaction?.fromAccount ||
                      resultState.draft.fromAccount
                    }
                    textClassName="text-xs"
                    successMessage="Account ID copied"
                  />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 p-3.5">
                <dt className="text-muted-foreground">To account</dt>
                <dd className="text-xs">
                  <ShortId
                    value={
                      resultState.transaction?.toAccount ||
                      resultState.draft.toAccount
                    }
                    textClassName="text-xs"
                    successMessage="Account ID copied"
                  />
                </dd>
              </div>
              <div className="flex items-center justify-between p-3.5">
                <dt className="text-muted-foreground">Date &amp; time</dt>
                <dd className="text-xs font-medium">
                  {formatDateTime(resultState.transaction?.createdAt || new Date())}
                </dd>
              </div>
              {resultState.draft?.note && (
                <div className="flex items-center justify-between gap-4 p-3.5">
                  <dt className="text-muted-foreground">Note (local)</dt>
                  <dd className="text-xs">{resultState.draft.note}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 p-3.5 bg-muted/20">
                <dt className="text-muted-foreground">Idempotency key</dt>
                <dd className="text-[11px] text-muted-foreground">
                  <ShortId
                    value={resultState.idempotencyKey}
                    textClassName="text-[11px] text-muted-foreground"
                    successMessage="Idempotency key copied"
                  />
                </dd>
              </div>
            </dl>

            <div className="no-print flex flex-wrap items-center gap-2.5">
              {resultState.outcome === "PENDING" && (
                <Button
                  type="button"
                  variant="navy"
                  onClick={handleCheckPendingStatus}
                  disabled={pendingCheckQuery.isFetching}
                >
                  <RefreshCw
                    className={`h-4 w-4 ${
                      pendingCheckQuery.isFetching ? "animate-spin" : ""
                    }`}
                  />
                  Check status
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" />
                Download receipt
              </Button>
              <Button type="button" onClick={handleSendAnother}>
                Send another
              </Button>
              <Button type="button" variant="ghost" asChild className="ml-auto">
                <Link to="/dashboard">Back to dashboard</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
