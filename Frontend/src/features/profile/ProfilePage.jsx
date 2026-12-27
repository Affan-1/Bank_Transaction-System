import { useNavigate } from "react-router-dom";
import { LogOut, Moon, Sun, Wallet, Mail, Calendar, Shield } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { ShortId } from "@/components/common/ShortId";
import { useAuth, useLogout } from "@/hooks/useAuth";
import { useAccounts } from "@/hooks/useAccounts";
import { useTheme } from "@/hooks/useTheme";
import { formatDate } from "@/lib/format";

/**
 * User profile, preferences, and session sign-out page.
 */
export function ProfilePage() {
  const { user, isSystemUser } = useAuth();
  const { accounts } = useAccounts();
  const { theme, toggleTheme } = useTheme();
  const logoutMutation = useLogout();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      toast.success("Signed out successfully");
    } catch {
      toast.info("Signed out locally");
    } finally {
      navigate("/login", { replace: true });
    }
  };

  const initials = (user?.username || "L")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Profile"
        description="Review your account details, appearance preferences, and session."
      />

      {/* Identity Card */}
      <Card>
        <CardContent className="flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy font-display text-2xl font-bold text-white dark:bg-emerald-500 dark:text-navy-dark">
            {initials}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-foreground">
                {user?.username}
              </h2>
              {isSystemUser && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  <Shield className="h-3 w-3" />
                  System User
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
            <div className="flex items-center gap-1.5 pt-0.5 text-xs text-muted-foreground">
              <span>User ID:</span>
              <ShortId
                value={user?._id}
                textClassName="text-xs text-muted-foreground"
                successMessage="User ID copied"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Details Grid */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5 flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-foreground">
              <Mail className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="truncate text-sm font-medium">{user?.email}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-foreground">
              <Calendar className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Member since</p>
              <p className="text-sm font-medium">
                {user?.createdAt ? formatDate(user.createdAt) : "Not provided"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-foreground">
              <Wallet className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Open accounts</p>
              <p className="text-sm font-semibold tabular-nums">{accounts.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Appearance & Session */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Preferences &amp; session</CardTitle>
          <CardDescription>
            Theme preference is stored locally; authentication stays cookie-based.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y pt-0">
          <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Appearance</p>
              <p className="text-xs text-muted-foreground">
                Currently using {theme === "dark" ? "dark" : "light"} mode.
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={toggleTheme}>
              {theme === "dark" ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  Switch to light
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" />
                  Switch to dark
                </>
              )}
            </Button>
          </div>

          <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Sign out</p>
              <p className="text-xs text-muted-foreground">
                Ends your current session and clears all cached account data.
              </p>
            </div>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleLogout}
              disabled={logoutMutation.isPending}
            >
              <LogOut className="h-4 w-4" />
              {logoutMutation.isPending ? "Signing out..." : "Log out"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
