import { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney, formatShortDay, safeDate } from "@/lib/format";
import { format } from "date-fns";

/**
 * Compact Recharts bar chart comparing money in (CREDIT) vs money out (DEBIT)
 * across the most recent up to 7 active transaction days.
 */
export function CashflowChart({ transactions = [] }) {
  const chartData = useMemo(() => {
    if (!transactions.length) return [];

    const byDay = new Map();
    for (const tx of transactions) {
      if (tx.status === "FAILED" || tx.status === "REVERSED") continue;
      const d = safeDate(tx.createdAt);
      if (!d) continue;
      const key = format(d, "yyyy-MM-dd");
      if (!byDay.has(key)) {
        byDay.set(key, {
          key,
          day: formatShortDay(d),
          inflow: 0,
          outflow: 0,
        });
      }
      const entry = byDay.get(key);
      const amount = Number(tx.amount) || 0;
      if (tx.direction === "CREDIT") {
        entry.inflow += amount;
      } else {
        entry.outflow += amount;
      }
    }

    return Array.from(byDay.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-7);
  }, [transactions]);

  if (!chartData.length) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Cash flow</CardTitle>
        <CardDescription>
          Money in vs. money out over the last {chartData.length} active{" "}
          {chartData.length === 1 ? "day" : "days"}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-56 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="hsl(var(--border))"
              />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) =>
                  v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                }
              />
              <Tooltip
                cursor={{ fill: "hsl(var(--muted))", opacity: 0.5 }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="rounded-xl border bg-popover px-3 py-2 text-xs shadow-elevated">
                      <p className="mb-1.5 font-semibold text-foreground">{label}</p>
                      {payload.map((item) => (
                        <div
                          key={item.dataKey}
                          className="flex items-center justify-between gap-4 py-0.5"
                        >
                          <span className="flex items-center gap-1.5 text-muted-foreground">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            {item.name}
                          </span>
                          <span className="font-semibold tabular-nums text-foreground">
                            {formatMoney(item.value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="inflow"
                name="Money in"
                fill="#10B981"
                radius={[6, 6, 0, 0]}
                maxBarSize={32}
              />
              <Bar
                dataKey="outflow"
                name="Money out"
                fill="#E11D48"
                radius={[6, 6, 0, 0]}
                maxBarSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
