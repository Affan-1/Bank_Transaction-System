import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/format";

/**
 * Renders formatted PKR monetary values with tabular numerals and directional color coding.
 * CREDIT (money in) renders emerald with a `+` sign; DEBIT (money out) renders rose with a `-` sign.
 */
export function MoneyText({
  amount,
  currency = "PKR",
  direction,
  className,
  showSign = true,
}) {
  const formatted = formatMoney(Math.abs(Number(amount) || 0), currency);

  let prefix = "";
  let colorClass = "";

  if (direction === "CREDIT") {
    prefix = showSign ? "+" : "";
    colorClass = "text-emerald-600 dark:text-emerald-400";
  } else if (direction === "DEBIT") {
    prefix = showSign ? "-" : "";
    colorClass = "text-rose-600 dark:text-rose-400";
  }

  return (
    <span className={cn("tabular-nums font-medium", colorClass, className)}>
      {prefix}
      {formatted}
    </span>
  );
}
