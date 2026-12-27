import { NavLink } from "react-router-dom";
import { Logo } from "@/components/common/Logo";
import { cn } from "@/lib/utils";
import { getNavItems } from "./navItems";

/**
 * Persistent desktop sidebar navigation.
 */
export function Sidebar({ isSystemUser }) {
  const items = getNavItems(isSystemUser);

  return (
    <aside
      aria-label="Primary navigation"
      className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r bg-card"
    >
      <div className="flex h-16 items-center px-6 border-b">
        <NavLink to="/dashboard" className="rounded-lg focus-visible:ring-offset-2">
          <Logo />
        </NavLink>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150",
                  isActive
                    ? "bg-navy text-white shadow-sm dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-1 dark:ring-emerald-500/30"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  item.admin && !isActive && "text-amber-700 dark:text-amber-400"
                )
              }
            >
              <Icon className="h-[1.15rem] w-[1.15rem] shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t p-4">
        <div className="rounded-xl bg-secondary/70 p-3.5">
          <p className="text-xs font-semibold text-foreground">
            Double-entry secured
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Every rupee, accounted for. Balances are verified directly by the
            ledger.
          </p>
        </div>
      </div>
    </aside>
  );
}
