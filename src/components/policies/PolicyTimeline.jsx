import { cn } from "@/lib/utils";
import { fmtDate, inr, statusLabel } from "@/lib/format";

const EVENT_TONE = {
  ISSUE: "bg-indigo-500",
  PREMIUM: "bg-emerald-500",
  GRACE_START: "bg-amber-500",
  LAPSE: "bg-rose-500",
  PAID_UP: "bg-slate-400",
  REVIVAL: "bg-violet-500",
  SURRENDER: "bg-fuchsia-500",
  DEATH_CLAIM: "bg-rose-600",
  MATURITY: "bg-teal-500",
};

export default function PolicyTimeline({ entries }) {
  if (!entries || entries.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border bg-muted/25 px-3 py-6 text-center text-[11.5px] text-muted-foreground">
        No ledger postings yet.
      </p>
    );
  }

  return (
    <ol className="relative space-y-4 pl-5">
      <span className="absolute left-[5px] top-1 h-[calc(100%-8px)] w-px bg-border" />
      {entries.map((entry) => (
        <li key={entry.id} className="relative">
          <span
            className={cn(
              "absolute -left-5 top-1 h-2.5 w-2.5 rounded-full ring-4 ring-background",
              EVENT_TONE[entry.event] || "bg-muted-foreground",
            )}
          />
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <p className="text-[12.5px] font-semibold text-foreground">
              {statusLabel(entry.event)}
              {entry.instalment_number ? (
                <span className="ml-1.5 font-normal text-muted-foreground">· instalment {entry.instalment_number}</span>
              ) : null}
            </p>
            <p className="pf-num text-[11.5px] text-muted-foreground">{fmtDate(entry.posting_date)}</p>
          </div>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">{entry.description}</p>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-muted-foreground">
            {Number(entry.premium) ? <span>Premium {inr(entry.premium)}</span> : null}
            {Number(entry.gst) ? <span>GST {inr(entry.gst)}</span> : null}
            {Number(entry.interest) ? <span>Interest {inr(entry.interest)}</span> : null}
            {Number(entry.amount) ? (
              <span className="pf-num font-medium text-foreground">Amount {inr(entry.amount)}</span>
            ) : null}
            <span>State after · {statusLabel(entry.state_after)}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}