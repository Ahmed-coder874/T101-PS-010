import { Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import StatusBadge from "@/components/common/StatusBadge";
import { fmtDate, inr } from "@/lib/format";

function ActivityCard({ title, to, items, emptyText, render }) {
  return (
    <Card className="flex flex-col border-border/70 p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-heading text-[13px] font-semibold text-foreground">{title}</p>
        <Link to={to} className="text-[11px] font-medium text-accent hover:underline">
          View all
        </Link>
      </div>
      {items.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border bg-muted/25 px-3 py-6">
          <p className="text-center text-[11.5px] text-muted-foreground">{emptyText}</p>
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {items.slice(0, 4).map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 py-2">
              {render(item)}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function ActivitySection({ activity }) {
  const proposals = activity?.recentProposals ?? [];
  const policies = activity?.recentPolicies ?? [];
  const payments = activity?.recentPayments ?? [];
  const revivals = activity?.recentRevivals ?? [];
  const claims = activity?.recentClaims ?? [];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <ActivityCard
        title="Recently registered proposals"
        to="/proposals"
        items={proposals}
        emptyText="No proposals registered yet."
        render={(p) => (
          <>
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium text-foreground">{p.applicant_name}</p>
              <p className="text-[10.5px] text-muted-foreground">
                {p.proposal_number} · {fmtDate(p.proposal_date)}
              </p>
            </div>
            <StatusBadge status={p.status} />
          </>
        )}
      />
      <ActivityCard
        title="Recently issued policies"
        to="/policies"
        items={policies}
        emptyText="No policies issued yet."
        render={(p) => (
          <>
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium text-foreground">{p.applicant_name}</p>
              <p className="text-[10.5px] text-muted-foreground">
                {p.policy_number} · {fmtDate(p.issue_date)}
              </p>
            </div>
            <StatusBadge status={p.status} />
          </>
        )}
      />
      <ActivityCard
        title="Recent premium payments"
        to="/premium-collection"
        items={payments}
        emptyText="No premium posted yet."
        render={(p) => (
          <>
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium text-foreground">{p.policy_number}</p>
              <p className="text-[10.5px] text-muted-foreground">
                Instalment {p.instalment_number} · {fmtDate(p.payment_date)}
              </p>
            </div>
            <span className="pf-num text-[12px] font-semibold text-foreground">{inr(p.total_amount)}</span>
          </>
        )}
      />
      <ActivityCard
        title="Recent revival requests"
        to="/revival"
        items={revivals}
        emptyText="No revival requests yet."
        render={(p) => (
          <>
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium text-foreground">{p.policy_number}</p>
              <p className="text-[10.5px] text-muted-foreground">{fmtDate(p.request_date)}</p>
            </div>
            <StatusBadge status={p.decision} />
          </>
        )}
      />
      <ActivityCard
        title="Recent death claims"
        to="/claims"
        items={claims}
        emptyText="No death claims registered."
        render={(p) => (
          <>
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium text-foreground">{p.policy_number}</p>
              <p className="text-[10.5px] text-muted-foreground">
                {p.cause} · {fmtDate(p.death_date)}
              </p>
            </div>
            <StatusBadge status={p.decision} />
          </>
        )}
      />
    </div>
  );
}