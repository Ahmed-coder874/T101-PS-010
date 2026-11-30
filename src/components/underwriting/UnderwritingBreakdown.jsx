import { Card } from "@/components/ui/card";
import { RULE_BOOK } from "@/lib/insurance-rules";
import { fmtDate, inr, num } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ShieldAlert, ShieldCheck, ShieldX, Timer } from "lucide-react";

const DECISION_STYLE = {
  ACCEPT: { cls: "border-emerald-500/30 bg-emerald-500/8 text-emerald-700 dark:text-emerald-400", icon: ShieldCheck, label: "Accepted" },
  ACCEPT_WITH_LOADING: { cls: "border-sky-500/30 bg-sky-500/8 text-sky-700 dark:text-sky-400", icon: ShieldCheck, label: "Accepted with loading" },
  POSTPONE: { cls: "border-amber-500/30 bg-amber-500/8 text-amber-700 dark:text-amber-400", icon: Timer, label: "Postponed" },
  DECLINE: { cls: "border-rose-500/30 bg-rose-500/8 text-rose-700 dark:text-rose-400", icon: ShieldX, label: "Declined" },
};

function Line({ label, value, strong, muted }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-border/60 py-1.5">
      <span className="text-[11.5px] text-muted-foreground">{label}</span>
      <span
        className={cn(
          "pf-num text-right text-[12px]",
          strong ? "font-semibold text-foreground" : muted ? "text-muted-foreground" : "text-foreground",
        )}
      >
        {value}
      </span>
    </div>
  );
}

export default function UnderwritingBreakdown({ result }) {
  if (!result) return null;
  const style = DECISION_STYLE[result.decision] || DECISION_STYLE.ACCEPT;
  const Icon = style.icon;

  return (
    <div className="space-y-4">
      <div className={cn("flex items-start gap-3 rounded-xl border px-3.5 py-3", style.cls)}>
        <Icon className="mt-0.5 h-4.5 w-4.5 shrink-0" />
        <div>
          <p className="text-[13px] font-semibold">{style.label}</p>
          <p className="text-[11.5px] leading-relaxed opacity-90">{result.summary}</p>
          {result.postpone_until ? (
            <p className="mt-1 text-[11.5px] font-medium">Reconsider on or after {fmtDate(result.postpone_until)}</p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-3.5">
          <p className="mb-1 font-heading text-[12px] font-semibold text-foreground">Risk assessment</p>
          <Line label="Entry age" value={`${num(result.entry_age)} years`} />
          <Line label="Rating age" value={`${num(result.rating_age)} years`} />
          <Line label="Base premium (rate table)" value={inr(result.base_premium)} />
          <Line label="Large sum assured discount" value={`− ${inr(result.large_sa_discount)}`} />
          <Line label="Percentage loading" value={`${num(result.percentage_loading)}%`} />
          <Line label="Loading amount" value={inr(result.loading_amount)} />
          <Line label="Occupation loading" value={inr(result.occupation_loading)} />
          <Line label="Annual premium" value={inr(result.annual_premium)} strong />
        </Card>

        <Card className="p-3.5">
          <p className="mb-1 font-heading text-[12px] font-semibold text-foreground">Instalment computation</p>
          <Line label="Frequency factor" value={num(result.frequency_factor)} />
          <Line label="Instalment premium" value={inr(result.instalment_premium)} />
          <Line label="GST rate" value={`${num(result.gst_rate)}%`} />
          <Line label="GST amount" value={inr(result.gst_amount)} />
          <Line label="Instalment total" value={inr(result.instalment_total)} strong />
          <Line label="Decided on" value={fmtDate(result.decided_on)} muted />
        </Card>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Applicable rule IDs
        </p>
        <div className="flex flex-wrap gap-1.5">
          {(result.rule_ids || []).map((id) => {
            const rule = RULE_BOOK.find((r) => r.id === id);
            return (
              <span
                key={id}
                title={rule ? `${rule.title}: ${rule.detail}` : id}
                className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-[10.5px] font-medium text-foreground ring-1 ring-inset ring-border"
              >
                <ShieldAlert className="h-3 w-3 text-muted-foreground" />
                {id}
                {rule ? <span className="text-muted-foreground">· {rule.title}</span> : null}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}