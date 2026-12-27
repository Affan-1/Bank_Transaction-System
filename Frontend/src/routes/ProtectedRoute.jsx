import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { Logo } from "@/components/common/Logo";

/**
 * Full-screen loading shell shown while resolving the current user session.
 */
export function SessionLoadingScreen() {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center bg-background p-6"
      aria-busy="true"
      aria-label="Loading your session"
    >
      <Logo size="lg" className="mb-8" />
      <div className="w-full max-w-sm space-y-3">
        <Skeleton className="h-4 w-3/4 mx-auto" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-10 w-1/2 mx-auto" />
      </div>
    </div>
  );
}

/**
 * Route guard that waits for ["me"] and redirects unauthenticated visitors to /login.
 */
export function ProtectedRoute() {
  const { isLoading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <SessionLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
