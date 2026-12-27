import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpenCheck,
  ShieldCheck,
  MailCheck,
  Lock,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/components/common/ThemeToggle";

const FEATURES = [
  {
    icon: BookOpenCheck,
    title: "Double-entry ledger",
    description:
      "Every transfer creates balanced debit and credit entries. Your balance is always derived directly from the immutable ledger—never guessed.",
  },
  {
    icon: ShieldCheck,
    title: "Safe retries with idempotency",
    description:
      "Flaky connection or accidental double-click? Each transfer carries a unique UUIDv7 key so a payment is never processed twice.",
  },
  {
    icon: MailCheck,
    title: "Instant email receipts",
    description:
      "Get clear, timestamped confirmation for completed transfers along with full transaction IDs and audit-ready receipt views.",
  },
];

/**
 * Public marketing/entry landing page for Ledgerly.
 */
export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="Ledgerly home">
            <Logo />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Button variant="ghost" size="sm" asChild>
              <Link to="/login">Log in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/register">
                Get started
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b bg-gradient-to-b from-card to-background">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 right-0 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 rounded-full bg-navy/5 blur-3xl dark:bg-emerald-500/5"
          />

          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:py-28">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Trusted PKR Double-Entry Banking
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Every rupee,{" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  accounted for.
                </span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Ledgerly brings calm precision to everyday transfers. Open PKR
                accounts in seconds, verify recipients before you send, and track
                every credit and debit with complete certainty.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button size="lg" className="w-full sm:w-auto" asChild>
                  <Link to="/register">
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto"
                  asChild
                >
                  <Link to="/login">Log in to your account</Link>
                </Button>
              </div>
            </div>

            {/* Calm preview card */}
            <div className="mx-auto mt-14 max-w-2xl">
              <Card className="overflow-hidden border shadow-elevated">
                <div className="flex items-center justify-between bg-navy px-6 py-4 text-white">
                  <div>
                    <p className="text-xs font-medium text-slate-300">
                      Total Ledger Balance
                    </p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl">
                      Rs&nbsp;248,500.00
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    ACTIVE · PKR
                  </span>
                </div>
                <CardContent className="grid grid-cols-1 divide-y p-0 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <div className="p-4">
                    <p className="text-xs text-muted-foreground">Account ID</p>
                    <p className="mt-1 font-mono text-sm font-medium text-foreground">
                      …a18d3f
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-muted-foreground">Last Transfer</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      +Rs&nbsp;42,000.00
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-muted-foreground">Idempotency</p>
                    <p className="mt-1 text-sm font-medium text-foreground">
                      UUIDv7 Protected
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Feature Cards */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-10 text-center">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Built like a real financial ledger
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Designed for accuracy, safe retries, and crystal-clear history.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={feature.title}
                  className="transition-shadow duration-200 hover:shadow-elevated"
                >
                  <CardContent className="p-6">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-foreground">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Security Note */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
          <div className="flex flex-col items-start gap-4 rounded-2xl border bg-card p-6 sm:flex-row sm:items-center sm:p-8 shadow-soft">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy text-emerald-400">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex-1">
              <h3 className="font-display text-base font-semibold text-foreground">
                Your session and transfers stay protected
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Authentication uses secure session cookies—never stored in local
                browser storage. Sensitive actions require explicit confirmation
                and are validated directly by the server.
              </p>
            </div>
            <Button variant="outline" size="sm" asChild className="shrink-0">
              <Link to="/register">Open an account</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <span>© {new Date().getFullYear()} Ledgerly. All rights reserved.</span>
          <span>Every rupee, accounted for.</span>
        </div>
      </footer>
    </div>
  );
}
