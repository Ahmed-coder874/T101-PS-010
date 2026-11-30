import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { compactInr, num } from "@/lib/format";

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

const axisProps = {
  stroke: "hsl(var(--muted-foreground))",
  fontSize: 10.5,
  tickLine: false,
  axisLine: false,
};

const tooltipProps = {
  contentStyle: {
    background: "hsl(var(--popover))",
    border: "1px solid hsl(var(--border))",
    borderRadius: 12,
    fontSize: 11.5,
    color: "hsl(var(--popover-foreground))",
    boxShadow: "0 12px 30px -18px rgba(2,6,23,0.5)",
  },
  labelStyle: { color: "hsl(var(--muted-foreground))", fontSize: 10.5, marginBottom: 2 },
};

function ChartCard({ title, subtitle, hasData, children, emptyText }) {
  return (
    <Card className="border-border/70 p-4">
      <div className="mb-3">
        <p className="font-heading text-[13px] font-semibold text-foreground">{title}</p>
        {subtitle ? <p className="text-[11px] text-muted-foreground">{subtitle}</p> : null}
      </div>
      {hasData ? (
        <div className="h-[210px] w-full">{children}</div>
      ) : (
        <div className="flex h-[210px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/25 px-4 text-center">
          <BarChart3 className="mb-2 h-5 w-5 text-muted-foreground/60" />
          <p className="text-[11.5px] text-muted-foreground">{emptyText}</p>
        </div>
      )}
    </Card>
  );
}

export default function ChartsSection({ charts }) {
  const monthly = charts?.monthlyPremium ?? [];
  const issuance = charts?.issuanceTrend ?? [];
  const decisions = charts?.underwritingDecisions ?? [];
  const statuses = charts?.statusDistribution ?? [];
  const products = charts?.productDistribution ?? [];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
      <ChartCard
        title="Monthly premium collection"
        subtitle="Last 6 months"
        hasData={monthly.length > 0}
        emptyText="No premium has been collected yet."
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={monthly} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="pfPremium" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.35} />
                <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="month" {...axisProps} />
            <YAxis {...axisProps} tickFormatter={(v) => compactInr(v)} width={54} />
            <Tooltip {...tooltipProps} formatter={(v) => compactInr(v)} />
            <Area
              type="monotone"
              dataKey="premium"
              stroke="hsl(var(--chart-1))"
              strokeWidth={2}
              fill="url(#pfPremium)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Policy issuance trend"
        subtitle="Policies issued per month"
        hasData={issuance.length > 0}
        emptyText="No policies issued yet."
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={issuance} margin={{ top: 4, right: 6, left: -22, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="month" {...axisProps} />
            <YAxis {...axisProps} allowDecimals={false} width={40} />
            <Tooltip {...tooltipProps} formatter={(v) => num(v)} />
            <Line
              type="monotone"
              dataKey="policies"
              stroke="hsl(var(--chart-2))"
              strokeWidth={2}
              dot={{ r: 2.5, fill: "hsl(var(--chart-2))" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Underwriting decisions"
        subtitle="Distribution of outcomes"
        hasData={decisions.length > 0}
        emptyText="No underwriting decisions recorded."
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={decisions} dataKey="value" nameKey="name" innerRadius={44} outerRadius={74} paddingAngle={2}>
              {decisions.map((entry, index) => (
                <Cell key={entry.name} fill={COLORS[index % COLORS.length]} stroke="hsl(var(--card))" />
              ))}
            </Pie>
            <Tooltip {...tooltipProps} formatter={(v) => num(v)} />
          </PieChart>
        </ResponsiveContainer>
        <Legend rows={decisions} />
      </ChartCard>

      <ChartCard
        title="Policy status distribution"
        subtitle="Live portfolio by state"
        hasData={statuses.length > 0}
        emptyText="No policies in the portfolio yet."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={statuses} margin={{ top: 4, right: 6, left: -22, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="name" {...axisProps} interval={0} tick={{ fontSize: 9.5 }} />
            <YAxis {...axisProps} allowDecimals={false} width={40} />
            <Tooltip {...tooltipProps} formatter={(v) => num(v)} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]} fill="hsl(var(--chart-1))" barSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Product-wise distribution"
        subtitle="Term vs endowment"
        hasData={products.length > 0}
        emptyText="No policies issued across products."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={products} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
            <XAxis type="number" {...axisProps} allowDecimals={false} />
            <YAxis type="category" dataKey="name" {...axisProps} width={74} />
            <Tooltip {...tooltipProps} formatter={(v) => num(v)} />
            <Bar dataKey="policies" radius={[0, 4, 4, 0]} barSize={18} fill="hsl(var(--chart-3))" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

function Legend({ rows }) {
  return (
    <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
      {rows.map((row, i) => (
        <span key={row.name} className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
          <span className="h-2 w-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
          {row.name} · {row.value}
        </span>
      ))}
    </div>
  );
}