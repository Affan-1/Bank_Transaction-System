import { CopyButton } from "@/components/common/CopyButton";
import { shortId } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Displays an ID in shortened form (last N characters, default 6) with an inline
 * copy button that copies the full ID and displays a "Copy full ID" tooltip.
 * Pass `full` to render the complete ID alongside its copy button.
 */
export function ShortId({
  value,
  tail = 6,
  full = false,
  fallback = "—",
  copyable = true,
  label = "Copy full ID",
  tooltip,
  successMessage = "Copied to clipboard",
  className,
  textClassName,
  buttonClassName,
}) {
  const stringValue =
    typeof value === "string" ? value.trim() : value ? String(value) : "";

  if (!stringValue) {
    return (
      <span className={cn("font-mono text-muted-foreground", textClassName)}>
        {fallback}
      </span>
    );
  }

  const display = full ? stringValue : shortId(stringValue, tail);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 align-middle",
        full && "w-full justify-between gap-2",
        className
      )}
    >
      <span
        className={cn(
          "font-mono",
          full ? "break-all" : "whitespace-nowrap",
          textClassName
        )}
      >
        {display}
      </span>
      {copyable && (
        <CopyButton
          value={stringValue}
          label={label}
          tooltip={tooltip || label}
          successMessage={successMessage}
          className={cn("h-6 w-6 shrink-0", buttonClassName)}
        />
      )}
    </span>
  );
}
