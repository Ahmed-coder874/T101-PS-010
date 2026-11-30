import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, CreditCard, History, RotateCcw } from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import PolicyTimeline from "@/components/policies/PolicyTimeline";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getPolicy } from "@/lib/policy-fns";
import { fmtDate, FREQUENCY_LABEL, inr, PRODUCT_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_authed/_shell/policies/$policyId")({
  head: () => ({ meta: [{ title: "Policy details — PolicyFlow" }] }),
  component: PolicyDetailPage,
});

function Fact({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="pf-num mt-1 font-heading text-[16px] font-bold text-foreground">{value}</p>
      {hint ? <p className="text-[10.5px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function PolicyDetailPage() {
  const { policyId } = Route.useParams();
  const getFn = useServerFn(getPolicy);
  const { data, isLoading, error } = useQuery({
    queryKey: ["policy", policyId],
    queryFn: () => getFn({ data: { policyId } }),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !data?.policy) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center">
        <p className="font-heading text-[14px] font-semibold">This policy could not be loaded</p>
        <p className="mt-1 text-[12px] text-muted-foreground">{error?.message || "It may have been removed."}</p>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link to="/policies">Back to policies</Link>
        </Button>
      </div>
    );
  }

  const { policy, payments, ledger, revivals, surrenders, claims } = data;
  const showPaidUp = ["PAID_UP", "LAPSED"].includes(policy.status) && policy.product === "ENDOWMENT";
  const servicing = [...revivals, ...surrenders, ...claims];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm" className="h-8 gap-1 px-2">
          <Link to="/policies">
            <ArrowLeft className="h-3.5 w-3.5" /> Policies
          </Link>
        </Button>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="pf-num font-heading text-[20px] font-bold text-foreground">{policy.policy_number}</h2>
              <StatusBadge status={policy.status} />
              <StatusBadge status={policy.product} />
            </div>
            <p className="mt-1 text-[13px] font-medium text-foreground">{policy.applicant_name}</p>
            <p className="text-[11.5px] text-muted-foreground">
              {PRODUCT_LABEL[policy.product]} · {policy.policy_term} years ·{" "}
              {FREQUENCY_LABEL[policy.premium_frequency]} · Proposal {policy.proposal_number}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[11.5px]">
            <span className="text-muted-foreground">Issue date</span>
            <span className="text-right font-medium text-foreground">{fmtDate(policy.issue_date)}</span>
            <span className="text-muted-foreground">Maturity date</span>
            <span className="text-right font-medium text-foreground">{fmtDate(policy.maturity_date)}</span>
            <span className="text-muted-foreground">Date of birth</span>
            <span className="text-right font-medium text-foreground">{fmtDate(policy.date_of_birth)}</span>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Fact label="Sum assured" value={inr(policy.sum_assured)} />
        <Fact label="Annual premium" value={inr(policy.annual_premium)} hint={`GST ${policy.gst_rate}%`} />
        <Fact label="Instalment premium" value={inr(policy.instalment_premium)} />
        <Fact
          label="Instalments paid"
          value={`${policy.instalments_paid}/${policy.total_instalments}`}
          hint={`Premiums ${inr(policy.premiums_paid_total || 0)}`}
        />
        <Fact
          label="Next due date"
          value={["SURRENDERED", "CLAIMED", "MATURED"].includes(policy.status) ? "—" : fmtDate(policy.next_due_date)}
          hint={policy.status === "IN_GRACE" ? "Within grace period" : undefined}
        />
      </div>

      {showPaidUp ? (
        <Card className="border-amber-500/30 bg-amber-500/5 p-4">
          <p className="font-heading text-[12.5px] font-semibold text-foreground">Paid-up valuation</p>
          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-[12px] sm:grid-cols-4">
            <span className="text-muted-foreground">
              Original sum assured <span className="pf-num block text-foreground">{inr(policy.sum_assured)}</span>
            </span>
            <span className="text-muted-foreground">
              Premiums paid <span className="pf-num block text-foreground">{policy.instalments_paid}</span>
            </span>
            <span className="text-muted-foreground">
              Premiums payable <span className="pf-num block text-foreground">{policy.total_instalments}</span>
            </span>
            <span className="text-muted-foreground">
              Paid-up sum assured{" "}
              <span className="pf-num block font-semibold text-foreground">{inr(policy.paid_up_sum_assured || 0)}</span>
            </span>
          </div>
          {policy.lapse_date ? (
            <p className="mt-2 text-[11.5px] text-muted-foreground">Lapse date: {fmtDate(policy.lapse_date)}</p>
          ) : null}
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-muted-foreground" />
            <p className="font-heading text-[12.5px] font-semibold text-foreground">Premium history</p>
          </div>
          {payments.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border bg-muted/25 px-3 py-6 text-center text-[11.5px] text-muted-foreground">
              No premium has been received for this policy yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-[10.5px] uppercase">Receipt</TableHead>
                  <TableHead className="text-[10.5px] uppercase">Instalment</TableHead>
                  <TableHead className="text-[10.5px] uppercase">Date</TableHead>
                  <TableHead className="text-right text-[10.5px] uppercase">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="pf-num text-[11.5px]">{payment.receipt_number}</TableCell>
                    <TableCell className="text-[11.5px]">{payment.instalment_number}</TableCell>
                    <TableCell className="text-[11.5px] text-muted-foreground">
                      {fmtDate(payment.payment_date)}
                    </TableCell>
                    <TableCell className="pf-num text-right text-[11.5px] font-medium">
                      {inr(payment.total_amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2">
            <History className="h-4 w-4 text-muted-foreground" />
            <p className="font-heading text-[12.5px] font-semibold text-foreground">Policy ledger</p>
          </div>
          <PolicyTimeline entries={ledger} />
        </Card>
      </div>

      {servicing.length > 0 ? (
        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-muted-foreground" />
            <p className="font-heading text-[12.5px] font-semibold text-foreground">Servicing requests</p>
          </div>
          <ul className="divide-y divide-border/70">
            {revivals.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-[12px]">
                <span className="text-muted-foreground">
                  Revival requested on {fmtDate(r.request_date)} · {r.outstanding_instalments} instalments
                </span>
                <span className="flex items-center gap-2">
                  <span className="pf-num font-medium text-foreground">{inr(r.total_amount)}</span>
                  <StatusBadge status={r.decision} />
                </span>
              </li>
            ))}
            {surrenders.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-[12px]">
                <span className="text-muted-foreground">
                  Surrender processed on {fmtDate(r.request_date)} at {r.percentage}%
                </span>
                <span className="flex items-center gap-2">
                  <span className="pf-num font-medium text-foreground">{inr(r.final_payout)}</span>
                  <StatusBadge status={r.decision} />
                </span>
              </li>
            ))}
            {claims.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-[12px]">
                <span className="text-muted-foreground">
                  Death claim ({r.cause.toLowerCase()}) on {fmtDate(r.death_date)}
                </span>
                <span className="flex items-center gap-2">
                  <span className="pf-num font-medium text-foreground">{inr(r.net_settlement)}</span>
                  <StatusBadge status={r.decision} />
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}