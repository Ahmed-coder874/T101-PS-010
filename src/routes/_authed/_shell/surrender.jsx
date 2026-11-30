import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { HandCoins, Loader2 } from "lucide-react";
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
import { createSurrender, getSurrenderDesk } from "@/lib/servicing-fns";
import { fmtDate, inr, todayISO } from "@/lib/format";

export const Route = createFileRoute("/_authed/_shell/surrender")({
  head: () => ({ meta: [{ title: "Surrender Management — PolicyFlow" }] }),
  component: SurrenderPage,
});

function SurrenderPage() {
  const queryClient = useQueryClient();
  const deskFn = useServerFn(getSurrenderDesk);
  const surrenderFn = useServerFn(createSurrender);

  const [policyId, setPolicyId] = useState("");
  const [requestDate, setRequestDate] = useState(todayISO());
  const [result, setResult] = useState(null);

  const { data, isLoading } = useQuery({ queryKey: ["surrender-desk"], queryFn: () => deskFn() });
  const policies = data?.policies ?? [];
  const requests = data?.requests ?? [];
  const selected = policies.find((p) => p.id === policyId) || null;

  const mutation = useMutation({
    mutationFn: (payload) => surrenderFn({ data: payload }),
    onSuccess: (res) => {
      setResult(res);
      toast.success(`Surrender settled at ${inr(res.quote.final_payout)}`);
      queryClient.invalidateQueries({ queryKey: ["surrender-desk"] });
      queryClient.invalidateQueries({ queryKey: ["policies"] });
      queryClient.invalidateQueries({ queryKey: ["ledger"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => toast.error(error?.message || "The surrender request could not be processed."),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Surrender management"
        description="Guaranteed surrender value applies to endowment policies only, based on completed years in force."
      />

      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <HandCoins className="h-4 w-4 text-muted-foreground" />
            <p className="font-heading text-[13px] font-semibold text-foreground">New surrender request</p>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : policies.length === 0 ? (
            <EmptyState
              icon={HandCoins}
              title="No eligible endowment policies"
              description="Term plans do not carry a guaranteed surrender value. Issue an endowment policy to use this module."
              compact
            />
          ) : (
            <div className="space-y-4">
              <div>
                <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Endowment policy</Label>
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

              <div>
                <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Surrender request date</Label>
                <Input type="date" value={requestDate} onChange={(e) => setRequestDate(e.target.value)} />
              </div>

              {selected ? (
                <div className="rounded-lg border border-border bg-muted/30 p-3 text-[11.5px]">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Issue date</span>
                    <span className="font-medium text-foreground">{fmtDate(selected.issue_date)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-muted-foreground">Instalment premium</span>
                    <span className="pf-num font-medium text-foreground">{inr(selected.instalment_premium)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-muted-foreground">Instalments paid</span>
                    <span className="pf-num font-medium text-foreground">
                      {selected.instalments_paid}/{selected.total_instalments}
                    </span>
                  </div>
                </div>
              ) : null}

              <Button
                className="w-full"
                disabled={!selected || mutation.isPending}
                onClick={() => mutation.mutate({ policyId, requestDate })}
              >
                {mutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                Calculate and settle surrender
              </Button>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <p className="font-heading text-[13px] font-semibold text-foreground">Surrender history</p>
          </div>
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          ) : requests.length === 0 ? (
            <EmptyState
              icon={HandCoins}
              title="No surrenders processed"
              description="Each guaranteed surrender value calculation is recorded here."
              compact
              className="m-4"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-[11px] uppercase tracking-wide">Policy</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Requested</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Years</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Percentage</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Payout</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="pf-num text-[11.5px] font-medium">{request.policy_number}</TableCell>
                    <TableCell className="text-[11.5px] text-muted-foreground">{fmtDate(request.request_date)}</TableCell>
                    <TableCell className="pf-num text-right text-[11.5px]">{request.years_in_force}</TableCell>
                    <TableCell className="pf-num text-right text-[11.5px]">{request.percentage}%</TableCell>
                    <TableCell className="pf-num text-right text-[11.5px] font-semibold">{inr(request.final_payout)}</TableCell>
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
            <DialogTitle>Surrender value statement</DialogTitle>
          </DialogHeader>
          {result ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                <span className="text-[12px] font-medium">{result.request.policy_number}</span>
                <StatusBadge status={result.policy.status} />
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
                <Line label="Years in force" value={`${result.quote.years_in_force}`} />
                <Line label="Premiums paid" value={inr(result.quote.premiums_paid)} />
                <Line label="Eligible premium (excl. year 1 & GST)" value={inr(result.quote.eligible_premium)} />
                <Line label="Applicable percentage" value={`${result.quote.percentage}%`} />
                <Line label="Guaranteed surrender value" value={inr(result.quote.guaranteed_value)} />
                <Line label="Deductions" value={inr(result.quote.deductions)} />
                <Line label="Final payout" value={inr(result.quote.final_payout)} strong />
              </dl>
              <p className="text-[11.5px] text-muted-foreground">{result.request.remarks}</p>
              <div className="flex flex-wrap gap-1.5">
                {(result.request.rule_ids || []).map((id) => (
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