import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Copies a string to the clipboard with instant visual confirmation and tooltip.
 */
export function CopyButton({
  value,
  label = "Copy full ID",
  tooltip,
  successMessage = "Copied to clipboard",
  size = "icon",
  variant = "ghost",
  className,
  showLabel = false,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e) => {
    e.stopPropagation();
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      toast.success(successMessage);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const tooltipText = copied ? "Copied" : tooltip || label;

  const button = (
    <Button
      type="button"
      variant={variant}
      size={showLabel ? "sm" : size}
      onClick={handleCopy}
      className={cn(
        "no-print",
        !showLabel && "h-7 w-7 text-muted-foreground hover:text-foreground",
        className
      )}
      aria-label={label}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
      {showLabel && <span>{copied ? "Copied" : label}</span>}
    </Button>
  );

  if (showLabel) {
    return button;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{tooltipText}</TooltipContent>
    </Tooltip>
  );
}
