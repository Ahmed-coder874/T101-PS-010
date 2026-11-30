import {
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  ScrollText,
  Activity,
  Timer,
  AlertTriangle,
  Archive,
  IndianRupee,
  Wallet,
  RotateCcw,
  HandCoins,
  HeartPulse,
} from "lucide-react";
import StatCard from "@/components/common/StatCard";
import { compactInr, num } from "@/lib/format";

const GROUPS = [
  {
    title: "Proposals",
    items: [
      { key: "totalProposals", label: "Total proposals", icon: FileText },
      { key: "approvedProposals", label: "Approved proposals", icon: CheckCircle2, tone: "green" },
      { key: "rejectedProposals", label: "Rejected proposals", icon: XCircle, tone: "red" },
      { key: "pendingUnderwriting", label: "Pending underwriting", icon: Clock, tone: "amber" },
    ],
  },
  {
    title: "Policies",
    items: [
      { key: "totalPolicies", label: "Total policies issued", icon: ScrollText },
      { key: "activePolicies", label: "Active policies", icon: Activity, tone: "green" },
      { key: "inGrace", label: "Policies in grace", icon: Timer, tone: "amber" },
      { key: "lapsedPolicies", label: "Lapsed policies", icon: AlertTriangle, tone: "red" },
      { key: "paidUpPolicies", label: "Paid-up policies", icon: Archive, tone: "slate" },
    ],
  },
  {
    title: "Premium",
    items: [
      { key: "premiumCollected", label: "Total premium collected", icon: IndianRupee, tone: "indigo", money: true },
      { key: "outstandingPremium", label: "Outstanding premium", icon: Wallet, tone: "amber", money: true },
    ],
  },
  {
    title: "Lifecycle events",
    items: [
      { key: "revivedPolicies", label: "Policies revived", icon: RotateCcw, tone: "indigo" },
      { key: "surrenderedPolicies", label: "Surrendered policies", icon: HandCoins, tone: "slate" },
      { key: "deathClaims", label: "Death claims processed", icon: HeartPulse, tone: "red" },
    ],
  },
];

export default function KpiSection({ metrics }) {
  return (
    <div className="space-y-6">
      {GROUPS.map((group) => (
        <section key={group.title}>
          <div className="mb-2.5 flex items-center gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">
              {group.title}
            </h3>
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {group.items.map((item) => (
              <StatCard
                key={item.key}
                label={item.label}
                tone={item.tone}
                icon={item.icon}
                value={item.money ? compactInr(metrics?.[item.key] ?? 0) : num(metrics?.[item.key] ?? 0)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}