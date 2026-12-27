import { Link, Outlet } from "react-router-dom";
import { ShieldOff, ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/**
 * Reusable access-denied panel for forbidden/system-only routes.
 */
export function AccessDeniedView({
  message = "This section is restricted to authorized system administrators.",
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="w-full max-w-md text-center">
        <CardContent className="pt-8 pb-8">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
            <ShieldOff className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-bold text-foreground">
            Access denied
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{message}</p>
          <Button asChild className="mt-6">
            <Link to="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              Back to dashboard
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Route guard enforcing that only system users can access /admin/* pages.
 * The backend independently enforces authorization.
 */
export function AdminRoute() {
  const { isSystemUser } = useAuth();

  if (!isSystemUser) {
    return <AccessDeniedView />;
  }

  return <Outlet />;
}
