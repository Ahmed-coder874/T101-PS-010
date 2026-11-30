import { Link } from "@tanstack/react-router";
import { FilePlus2, Sparkles } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import KpiSection from "@/components/dashboard/KpiSection";
import ChartsSection from "@/components/dashboard/ChartsSection";
import ActivitySection from "@/components/dashboard/ActivitySection";
import { Button } from "@/components/ui/button";

export const EMPTY_DASHBOARD = {
  metrics: {
    totalProposals: 0,
    approvedProposals: 0,
    rejectedProposals: 0,
    pendingUnderwriting: 0,
    totalPolicies: 0,
    activePolicies: 0,
    inGrace: 0,
    lapsedPolicies: 0,
    paidUpPolicies: 0,
    premiumCollected: 0,
    outstandingPremium: 0,
    revivedPolicies: 0,
    surrenderedPolicies: 0,
    deathClaims: 0,
  },
  charts: {
    monthlyPremium: [],
    issuanceTrend: [],
    underwritingDecisions: [],
    statusDistribution: [],
    productDistribution: [],
  },
  activity: {
    recentProposals: [],
    recentPolicies: [],
    recentPayments: [],
    recentRevivals: [],
    recentClaims: [],
  },
};

export default function DashboardView({ data }) {
  const metrics = data?.metrics ?? EMPTY_DASHBOARD.metrics;
  const isEmpty =
    metrics.totalProposals === 0 && metrics.totalPolicies === 0 && metrics.premiumCollected === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portfolio overview"
        description="Every figure below is calculated from your organisation's own records."
        actions={
          <Button asChild size="sm" className="gap-1.5">
            <Link to="/proposals">
              <FilePlus2 className="h-4 w-4" /> New proposal
            </Link>
          </Button>
        }
      />

      {isEmpty ? (
        <div className="flex items-start gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/5 px-4 py-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
          <div>
            <p className="text-[12.5px] font-semibold text-foreground">Your workspace is ready</p>
            <p className="text-[11.5px] leading-relaxed text-muted-foreground">
              Register your first proposal to run automated underwriting and issue a policy. Counters and charts
              stay at zero until real records exist.
            </p>
          </div>
        </div>
      ) : null}

      <KpiSection metrics={metrics} />

      <section>
        <div className="mb-2.5 flex items-center gap-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Analytics</h3>
          <div className="h-px flex-1 bg-border" />
        </div>
        <ChartsSection charts={data?.charts} />
      </section>

      <section>
        <div className="mb-2.5 flex items-center gap-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Recent activity</h3>
          <div className="h-px flex-1 bg-border" />
        </div>
        <ActivitySection activity={data?.activity} />
      </section>
    </div>
  );
}