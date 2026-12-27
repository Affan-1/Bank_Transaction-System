import {
  LayoutDashboard,
  Wallet,
  Send,
  ArrowLeftRight,
  User,
  ShieldAlert,
} from "lucide-react";

/**
 * Returns sidebar navigation items filtered by the user's role.
 * @param {boolean} isSystemUser
 */
export function getNavItems(isSystemUser) {
  const items = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/accounts", label: "Accounts", icon: Wallet },
    { to: "/send", label: "Send Money", icon: Send },
    { to: "/transactions", label: "Transactions", icon: ArrowLeftRight },
    { to: "/profile", label: "Profile", icon: User },
  ];

  if (isSystemUser) {
    items.push({
      to: "/admin/funds",
      label: "System Admin",
      icon: ShieldAlert,
      admin: true,
    });
  }

  return items;
}
