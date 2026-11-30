import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { HeartPulse, Loader2 } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createClaim, getClaimDesk } from "@/lib/servicing-fns";
import { fmtDate, inr, todayISO } from "@/lib/format";

export const Route = createFileRoute("/_authed/_shell/claims")({
  head: () => ({ meta: [{ title: "Death Claims — PolicyFlow" }] }),
  component: ClaimsPage,
});

function ClaimsPage() {
  const queryClient = useQueryClient();
  const deskFn = useServerFn(getClaimDesk);
  const claimFn = useServerFn(createClaim);

  const [policyId, setPolicyId] = useState("");
  const [deathDate, setDeathDate] = useState(todayISO());
  const [cause, setCause] = useState("NATURAL");
  const [result, setResult] = useState(null);

  const { data, isLoading } = useQuery({ queryKey: ["claim-desk"], queryFn: () => deskFn() });
  const policies = data?.policies ?? [];
  const claims = data?.claims ?? [];
  const selected = policies.find((p) => p.id === policyId) || null;

  const mutation = useMutation({
    mutationFn: (payload) => claimFn({ data: payload }),
    onSuccess: (res) => {
      setResult(res);
      toast[res.claim.decision === "ADMITTED" ? "success" : "warning"](
        `Claim ${res.claim.decision.toLowerCase()} · net ${inr(res.claim.net_settlement)}`,
      );
      queryClient.invalidateQueries({ queryKey: ["claim-desk"] });
      queryClient.invalidateQueries({ queryKey: ["policies"] });
      queryClient.invalidateQueries({ queryKey: ["ledger"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => toast.error(error?.message || "The claim could not be adjudicated."),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Death claims"
        description="Claims are validated against the policy state at the date of death, the cause of death and the applicable exclusions."
      />

      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <HeartPulse className="h-4 w-4 text-muted-foreground" />
            <p className="font-heading text-[13px] font-semibold text-foreground">Register a death claim</p>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : policies.length === 0 ? (
            <EmptyState
              icon={HeartPulse}
              title="No claimable policies"
              description="Surrendered, claimed and matured policies are excluded from claim registration."
              compact
            />
          ) : (
            <div className="space-y-4">
              <div>
                <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Policy</Label>
                <Select value={policyId} onValueChange={setPolicyId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a policy" />
                  </SelectTrigger>
                  <SelectContent>
                    {policies.map((policy) => (
                      <SelectItem key={policy.id} value={policy.id}>
                        {policy.policy_number} · {policy.applicant_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Date of death</Label>
                  <Input type="date" value={deathDate} onChange={(e) => setDeathDate(e.target.value)} />
                </div>
                <div>
                  <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Cause of death</Label>
                  <Select value={cause} onValueChange={setCause}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACCIDENT">Accident</SelectItem>
                      <SelectItem value="NATURAL">Natural</SelectItem>
                      <SelectItem value="SUICIDE">Suicide</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {selected ? (
                <div className="rounded-lg border border-border bg-muted/30 p-3 text-[11.5px]">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Policy status</span>
                    <StatusBadge status={selected.status} />
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-muted-foreground">Sum assured</span>
                    <span className="pf-num font-medium text-foreground">{inr(selected.sum_assured)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-muted-foreground">Issue date</span>
                    <span className="font-medium text-foreground">{fmtDate(selected.issue_date)}</span>
                  </div>
                </div>
              ) : null}

              <Button
                className="w-full"
                disabled={!selected || mutation.isPending}
                onClick={() => mutation.mutate({ policyId, deathDate, cause })}
              >
                {mutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                Adjudicate claim
              </Button>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <p className="font-heading text-[13px] font-semibold text-foreground">Claim register</p>
          </div>
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          ) : claims.length === 0 ? (
            <EmptyState
              icon={HeartPulse}
              title="No death claims registered"
              description="Adjudicated claims with their settlement amounts appear here."
              compact
              className="m-4"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-[11px] uppercase tracking-wide">Policy</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Death date</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Cause</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Decision</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Settlement</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {claims.map((claim) => (
                  <TableRow key={claim.id}>
                    <TableCell className="pf-num text-[11.5px] font-medium">{claim.policy_number}</TableCell>
                    <TableCell className="text-[11.5px] text-muted-foreground">{fmtDate(claim.death_date)}</TableCell>
                    <TableCell className="text-[11.5px] capitalize">{claim.cause.toLowerCase()}</TableCell>
                    <TableCell>
                      <StatusBadge status={claim.decision} />
                    </TableCell>
                    <TableCell className="pf-num text-right text-[11.5px] font-semibold">
                      {inr(claim.net_settlement)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>

      <Dialog open={Boolean(result)} onOpenChange={() => setResult(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Claim {result?.claim.decision.toLowerCase()}</DialogTitle>
          </DialogHeader>
          {result ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                <span className="text-[12px] font-medium">{result.claim.policy_number}</span>
                <StatusBadge status={result.claim.decision} />
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
                <Line label="Date of death" value={fmtDate(result.claim.death_date)} />
                <Line label="Cause" value={result.claim.cause} />
                <Line label="Status at death" value={result.claim.status_at_death} />
                <Line label="Sum assured" value={inr(result.claim.sum_assured)} />
                <Line label="Premium deduction" value={inr(result.claim.premium_deduction)} />
                <Line label="Net settlement" value={inr(result.claim.net_settlement)} strong />
              </dl>
              <p className="text-[11.5px] leading-relaxed text-muted-foreground">{result.claim.remarks}</p>
              <div className="flex flex-wrap gap-1.5">
                {(result.claim.rule_ids || []).map((id) => (
                  <span key={id} className="rounded bg-muted px-1.5 py-0.5 text-[10.5px] font-medium ring-1 ring-inset ring-border">
                    {id}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Line({ label, value, strong }) {
  return (
    <div>
      <dt className="text-[10.5px] uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className={`pf-num text-[12px] ${strong ? "font-semibold text-foreground" : "text-foreground"}`}>{value}</dd>
    </div>
  );
}