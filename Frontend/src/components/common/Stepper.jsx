import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Horizontal step indicator for multi-step flows such as Send Money.
 * @param {{ steps: Array<{ id: number, label: string }>, currentStep: number }} props
 */
export function Stepper({ steps, currentStep, className }) {
  return (
    <nav aria-label="Progress" className={cn("w-full", className)}>
      <ol className="flex items-center justify-between gap-2">
        {steps.map((step, index) => {
          const isCompleted = currentStep > step.id;
          const isCurrent = currentStep === step.id;

          return (
            <li
              key={step.id}
              className={cn(
                "flex items-center gap-2.5",
                index < steps.length - 1 && "flex-1"
              )}
              aria-current={isCurrent ? "step" : undefined}
            >
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                  isCompleted &&
                    "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-navy-dark",
                  isCurrent &&
                    "bg-navy text-white ring-4 ring-emerald-500/20 dark:bg-emerald-500 dark:text-navy-dark",
                  !isCompleted &&
                    !isCurrent &&
                    "bg-muted text-muted-foreground"
                )}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : step.id}
              </span>
              <span
                className={cn(
                  "hidden text-sm font-medium sm:inline",
                  isCurrent ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
              {index < steps.length - 1 && (
                <div
                  className={cn(
                    "mx-1 h-0.5 flex-1 rounded-full transition-colors",
                    isCompleted
                      ? "bg-emerald-500"
                      : "bg-border"
                  )}
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
