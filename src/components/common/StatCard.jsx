import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const TONES = {
  default: "bg-primary/8 text-primary",
  indigo: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  amber: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  red: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  slate: "bg-muted text-muted-foreground",
};

export default function StatCard({ label, value, icon: Icon, tone = "default", hint }) {
  return (
    <Card className="group relative overflow-hidden border-border/70 p-4 transition-shadow hover:shadow-[0_10px_30px_-18px_rgba(15,23,42,0.35)]">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11.5px] font-medium leading-tight text-muted-foreground">{label}</p>
        {Icon ? (
          <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg", TONES[tone])}>
            <Icon className="h-3.5 w-3.5" />
          </span>
        ) : null}
      </div>
      <p className="pf-num mt-2 font-heading text-[22px] font-bold leading-none text-foreground">{value}</p>
      {hint ? <p className="mt-1.5 text-[10.5px] text-muted-foreground">{hint}</p> : null}
    </Card>
  );
}