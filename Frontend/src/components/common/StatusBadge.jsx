import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  Clock,
  XCircle,
  RotateCcw,
  ShieldCheck,
  Snowflake,
  Ban,
} from "lucide-react";

const STATUS_CONFIG = {
  // Account statuses
  ACTIVE: {
    label: "Active",
    variant: "success",
    icon: ShieldCheck,
  },
  FROZEN: {
    label: "Frozen",
    variant: "warning",
    icon: Snowflake,
  },
  CLOSED: {
    label: "Closed",
    variant: "danger",
    icon: Ban,
  },
  // Transaction statuses
  COMPLETED: {
    label: "Completed",
    variant: "success",
    icon: CheckCircle2,
  },
  PENDING: {
    label: "Pending",
    variant: "warning",
    icon: Clock,
  },
  FAILED: {
    label: "Failed",
    variant: "danger",
    icon: XCircle,
  },
  REVERSED: {
    label: "Reversed",
    variant: "neutral",
    icon: RotateCcw,
  },
};

/**
 * Consistent status badge for accounts and transactions.
 */
export function StatusBadge({ status, showIcon = true, className }) {
  const normalized = String(status || "").toUpperCase();
  const config = STATUS_CONFIG[normalized] || {
    label: status || "Unknown",
    variant: "neutral",
    icon: Clock,
  };
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className={className}>
      {showIcon && <Icon className="h-3 w-3" aria-hidden="true" />}
      <span>{config.label}</span>
    </Badge>
  );
}
