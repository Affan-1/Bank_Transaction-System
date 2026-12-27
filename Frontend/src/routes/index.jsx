import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProtectedRoute } from "./ProtectedRoute";
import { GuestRoute } from "./GuestRoute";
import { AdminRoute } from "./AdminRoute";
import { LandingPage } from "@/features/auth/LandingPage";
import { LoginPage } from "@/features/auth/LoginPage";
import { RegisterPage } from "@/features/auth/RegisterPage";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { AccountsPage } from "@/features/accounts/AccountsPage";
import { SendMoneyPage } from "@/features/send-money/SendMoneyPage";
import { TransactionsPage } from "@/features/transactions/TransactionsPage";
import { ProfilePage } from "@/features/profile/ProfilePage";
import { AdminFundsPage } from "@/features/admin/AdminFundsPage";
import { NotFoundPage } from "@/components/common/NotFoundPage";

export const router = createBrowserRouter([
  {
    element: <GuestRoute />,
    children: [
      { path: "/", element: <LandingPage /> },
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/dashboard", element: <DashboardPage /> },
          { path: "/accounts", element: <AccountsPage /> },
          { path: "/send", element: <SendMoneyPage /> },
          { path: "/transactions", element: <TransactionsPage /> },
          { path: "/profile", element: <ProfilePage /> },
          {
            element: <AdminRoute />,
            children: [{ path: "/admin/funds", element: <AdminFundsPage /> }],
          },
        ],
      },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]);
