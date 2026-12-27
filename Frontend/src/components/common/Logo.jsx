import { cn } from "@/lib/utils";

/**
 * Ledgerly brand mark (inline SVG stacked-ledger "L" glyph) and optional wordmark.
 */
export function Logo({ className, showWordmark = true, size = "md" }) {
  const iconSize = size === "sm" ? "h-7 w-7" : size === "lg" ? "h-10 w-10" : "h-8 w-8";
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconSize, "shrink-0")}
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="10" fill="#0B1B3A" />
        {/* Stacked ledger lines forming an L */}
        <rect x="10" y="9" width="4.5" height="18" rx="2" fill="#10B981" />
        <rect x="10" y="22.5" width="16" height="4.5" rx="2" fill="#10B981" />
        <rect x="17" y="16" width="9" height="3.2" rx="1.6" fill="#6EE7B7" opacity="0.85" />
        <rect x="17" y="10" width="6" height="3.2" rx="1.6" fill="#A7F3D0" opacity="0.65" />
      </svg>
      {showWordmark && (
        <span
          className={cn(
            "font-display font-bold tracking-tight text-foreground",
            textSize
          )}
        >
          Ledgerly
        </span>
      )}
    </span>
  );
}
