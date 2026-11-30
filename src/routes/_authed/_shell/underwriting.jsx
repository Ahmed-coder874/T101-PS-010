import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Play, ScrollText, ShieldCheck, Eye } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import UnderwritingBreakdown from "@/components/underwriting/UnderwritingBreakdown";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { issuePolicy, listUnderwriting, runUnderwriting } from "@/lib/policy-fns";
import { fmtDate, inr, PRODUCT_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_authed/_shell/underwriting")({
  head: () => ({ meta: [{ title: "Underwriting — PolicyFlow" }] }),
  component: UnderwritingPage,
});

function UnderwritingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const listFn = useServerFn(listUnderwriting);
  const runFn = useServerFn(runUnderwriting);
  const issueFn = useServerFn(issuePolicy);
  const [viewing, setViewing] = useState(null);

  const { data, isLoading } = useQuery({ queryKey: ["underwriting"], queryFn: () => listFn() });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["underwriting"] });
    queryClient.invalidateQueries({ queryKey: ["proposals"] });
    queryClient.invalidateQueries({ queryKey: ["policies"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const runMutation = useMutation({
    mutationFn: (id) => runFn({ data: { proposalId: id } }),
    onSuccess: (res) => {
      toast.success(`Decision recorded: ${res.result.decision.replaceAll("_", " ").toLowerCase()}`);
      setViewing(res.result);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "Underwriting failed."),
  });

  const issueMutation = useMutation({
    mutationFn: (id) => issueFn({ data: { proposalId: id } }),
    onSuccess: (res) => {
      toast.success(`Policy ${res.policy.policy_number} issued`);
      refresh();
      navigate({ to: "/policies" });
    },
    onError: (error) => toast.error(error?.message || "The policy could not be issued."),
  });

  const pending = data?.pending ?? [];
  const results = data?.results ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Underwriting"
        description="Every decision is produced by the rules engine and recorded with the rule IDs that applied."
      />

      <section>
        <div className="mb-2.5 flex items-center gap-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">
            Awaiting a decision
          </h3>
          <div className="h-px flex-1 bg-border" />
          <span className="text-[11px] text-muted-foreground">{pending.length} proposal(s)</span>
        </div>

        <Card className="overflow-hidden">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : pending.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="Nothing awaiting underwriting"
              description="Proposals appear here as soon as they are registered."
              compact
              className="m-4"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-[11px] uppercase tracking-wide">Proposal</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Applicant</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Product</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Sum assured</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pending.map((proposal) => (
                  <TableRow key={proposal.id}>
                    <TableCell className="pf-num text-[12px] font-medium">{proposal.proposal_number}</TableCell>
                    <TableCell className="text-[12.5px]">{proposal.applicant_name}</TableCell>
                    <TableCell className="text-[12px] text-muted-foreground">
                      {PRODUCT_LABEL[proposal.product]}
                    </TableCell>
                    <TableCell className="pf-num text-right text-[12px]">{inr(proposal.sum_assured)}</TableCell>
                    <TableCell>
                      <StatusBadge status={proposal.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      {["ACCEPT", "ACCEPT_WITH_LOADING"].includes(proposal.status) ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1 text-[11.5px]"
                          disabled={issueMutation.isPending}
                          onClick={() => issueMutation.mutate(proposal.id)}
                        >
                          <ScrollText className="h-3.5 w-3.5" /> Issue policy
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          className="h-7 gap-1 text-[11.5px]"
                          disabled={runMutation.isPending}
                          onClick={() => runMutation.mutate(proposal.id)}
                        >
                          <Play className="h-3.5 w-3.5" /> Run underwriting
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section>
        <div className="mb-2.5 flex items-center gap-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">
            Decision history
          </h3>
          <div className="h-px flex-1 bg-border" />
        </div>

        <Card className="overflow-hidden">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No decisions recorded"
              description="Run underwriting on a proposal to see the full premium calculation here."
              compact
              className="m-4"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-[11px] uppercase tracking-wide">Proposal</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Applicant</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Decision</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Rating age</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Annual premium</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Instalment total</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Decided</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((result) => (
                  <TableRow key={result.id}>
                    <TableCell className="pf-num text-[12px] font-medium">{result.proposal_number}</TableCell>
                    <TableCell className="text-[12.5px]">{result.applicant_name}</TableCell>
                    <TableCell>
                      <StatusBadge status={result.decision} />
                    </TableCell>
                    <TableCell className="pf-num text-right text-[12px]">{result.rating_age}</TableCell>
                    <TableCell className="pf-num text-right text-[12px]">{inr(result.annual_premium)}</TableCell>
                    <TableCell className="pf-num text-right text-[12px]">{inr(result.instalment_total)}</TableCell>
                    <TableCell className="text-[12px] text-muted-foreground">{fmtDate(result.decided_on)}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setViewing(result)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <Dialog open={Boolean(viewing)} onOpenChange={() => setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Underwriting result · {viewing?.proposal_number} · {viewing?.applicant_name}
            </DialogTitle>
          </DialogHeader>
          <UnderwritingBreakdown result={viewing} />
        </DialogContent>
      </Dialog>
    </div>
  );
}