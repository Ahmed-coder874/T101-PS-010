import { cn } from "@/lib/utils";

export default function EmptyState({ icon: Icon, title, description, action, className, compact }) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 px-6 text-center",
        compact ? "py-8" : "py-14",
        className,
      )}
    >
      {Icon ? (
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-background text-muted-foreground shadow-sm">
          <Icon className="h-5 w-5" />
        </span>
      ) : null}
      <p className="font-heading text-[13.5px] font-semibold text-foreground">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-[12px] leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}