import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/common/Logo";
import { useLogout } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { getNavItems } from "./navItems";

/**
 * Mobile bottom-sheet navigation drawer triggered from the header menu button.
 */
export function MobileNav({ open, onOpenChange, isSystemUser }) {
  const items = getNavItems(isSystemUser);
  const logoutMutation = useLogout();
  const navigate = useNavigate();

  const handleLogout = async () => {
    onOpenChange(false);
    try {
      await logoutMutation.mutateAsync();
      toast.success("Signed out successfully");
    } catch {
      toast.info("Signed out locally");
    } finally {
      navigate("/login", { replace: true });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="pb-8 lg:hidden">
        <SheetHeader className="pb-4 border-b">
          <SheetTitle>
            <Logo size="sm" />
          </SheetTitle>
        </SheetHeader>

        <nav
          aria-label="Mobile navigation"
          className="mt-4 grid grid-cols-1 gap-1.5"
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => onOpenChange(false)}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-navy text-white dark:bg-emerald-500/20 dark:text-emerald-300"
                      : "text-foreground hover:bg-secondary",
                    item.admin && !isActive && "text-amber-700 dark:text-amber-400"
                  )
                }
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-5 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            className="w-full justify-center text-rose-600 hover:text-rose-700 dark:text-rose-400"
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
