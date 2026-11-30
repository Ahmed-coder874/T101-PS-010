import { cn } from "@/lib/utils";
import { statusLabel } from "@/lib/format";

const TONE = {
  PENDING: "bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-amber-500/20",
  ACCEPT: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20",
  ACCEPT_WITH_LOADING: "bg-sky-500/10 text-sky-700 dark:text-sky-400 ring-sky-500/20",
  POSTPONE: "bg-orange-500/10 text-orange-700 dark:text-orange-400 ring-orange-500/20",
  DECLINE: "bg-rose-500/10 text-rose-700 dark:text-rose-400 ring-rose-500/20",
  REJECTED: "bg-rose-500/10 text-rose-700 dark:text-rose-400 ring-rose-500/20",
  ISSUED: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 ring-indigo-500/20",
  REVIVED: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 ring-indigo-500/20",
  IN_GRACE: "bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-amber-500/20",
  LAPSED: "bg-rose-500/10 text-rose-700 dark:text-rose-400 ring-rose-500/20",
  PAID_UP: "bg-slate-500/10 text-slate-700 dark:text-slate-300 ring-slate-500/20",
  SURRENDERED: "bg-violet-500/10 text-violet-700 dark:text-violet-400 ring-violet-500/20",
  CLAIMED: "bg-slate-800/10 text-slate-800 dark:bg-slate-200/10 dark:text-slate-200 ring-slate-500/20",
  MATURED: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20",
  APPROVED: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20",
  ADMITTED: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20",
  TERM: "bg-primary/8 text-primary ring-primary/15",
  ENDOWMENT: "bg-violet-500/10 text-violet-700 dark:text-violet-400 ring-violet-500/20",
};

export default function StatusBadge({ status, className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1 ring-inset",
        TONE[status] || "bg-muted text-muted-foreground ring-border",
        className,
      )}
    >
      {statusLabel(status)}
    </span>
  );
}