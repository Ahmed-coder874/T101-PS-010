import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, RotateCcw } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createRevival, getRevivalDesk } from "@/lib/servicing-fns";
import { fmtDate, inr, todayISO } from "@/lib/format";

export const Route = createFileRoute("/_authed/_shell/revival")({
  head: () => ({ meta: [{ title: "Revival Management — PolicyFlow" }] }),
  component: RevivalPage,
});

function RevivalPage() {
  const queryClient = useQueryClient();
  const deskFn = useServerFn(getRevivalDesk);
  const revivalFn = useServerFn(createRevival);

  const [policyId, setPolicyId] = useState("");
  const [requestDate, setRequestDate] = useState(todayISO());
  const [medicalAdverse, setMedicalAdverse] = useState(false);
  const [result, setResult] = useState(null);

  const { data, isLoading } = useQuery({ queryKey: ["revival-desk"], queryFn: () => deskFn() });
  const policies = data?.policies ?? [];
  const requests = data?.requests ?? [];
  const selected = policies.find((p) => p.id === policyId) || null;

  const mutation = useMutation({
    mutationFn: (payload) => revivalFn({ data: payload }),
    onSuccess: (res) => {
      setResult(res);
      toast.success(res.revived ? "Policy revived" : "Revival declined and recorded");
      queryClient.invalidateQueries({ queryKey: ["revival-desk"] });
      queryClient.invalidateQueries({ queryKey: ["policies"] });
      queryClient.invalidateQueries({ queryKey: ["ledger"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => toast.error(error?.message || "The revival request could not be processed."),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Revival management"
        description="Revive lapsed or paid-up policies within five years of the first unpaid premium, with arrears and 9% simple interest."
      />

      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-muted-foreground" />
            <p className="font-heading text-[13px] font-semibold text-foreground">New revival request</p>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : policies.length === 0 ? (
            <EmptyState
              icon={RotateCcw}
              title="No lapsed policies"
              description="Policies appear here once a premium is unpaid beyond its grace period."
              compact
            />
          ) : (
            <div className="space-y-4">
              <div>
                <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Lapsed or paid-up policy</Label>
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
                <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Revival request date</Label>
                <Input type="date" value={requestDate} onChange={(e) => setRequestDate(e.target.value)} />
              </div>

              {selected ? (
                <div className="rounded-lg border border-border bg-muted/30 p-3 text-[11.5px]">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Lapse date</span>
                    <span className="font-medium text-foreground">{fmtDate(selected.lapse_date)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-muted-foreground">First unpaid premium</span>
                    <span className="font-medium text-foreground">{fmtDate(selected.first_unpaid_due_date)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-muted-foreground">Instalments paid</span>
                    <span className="pf-num font-medium text-foreground">
                      {selected.instalments_paid}/{selected.total_instalments}
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
                <div>
                  <p className="text-[12px] font-medium text-foreground">Adverse medical findings</p>
                  <p className="text-[10.5px] text-muted-foreground">
                    Required when the lapse exceeds six months
                  </p>
                </div>
                <Switch checked={medicalAdverse} onCheckedChange={setMedicalAdverse} />
              </div>

              <Button
                className="w-full"
                disabled={!selected || mutation.isPending}
                onClick={() => mutation.mutate({ policyId, requestDate, medicalAdverse })}
              >
                {mutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                Process revival
              </Button>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <p className="font-heading text-[13px] font-semibold text-foreground">Revival history</p>
          </div>
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          ) : requests.length === 0 ? (
            <EmptyState
              icon={RotateCcw}
              title="No revival requests yet"
              description="Every revival quotation and its outcome is recorded here."
              compact
              className="m-4"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-[11px] uppercase tracking-wide">Policy</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Requested</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Arrears</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Interest</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Total</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Decision</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="pf-num text-[11.5px] font-medium">{request.policy_number}</TableCell>
                    <TableCell className="text-[11.5px] text-muted-foreground">{fmtDate(request.request_date)}</TableCell>
                    <TableCell className="pf-num text-right text-[11.5px]">{inr(request.arrears)}</TableCell>
                    <TableCell className="pf-num text-right text-[11.5px]">{inr(request.interest)}</TableCell>
                    <TableCell className="pf-num text-right text-[11.5px] font-semibold">{inr(request.total_amount)}</TableCell>
                    <TableCell>
                      <StatusBadge status={request.decision} />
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
            <DialogTitle>Revival {result?.revived ? "approved" : "declined"}</DialogTitle>
          </DialogHeader>
          {result ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                <span className="text-[12px] font-medium">{result.request.policy_number}</span>
                <StatusBadge status={result.request.decision} />
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px]">
                <Line label="Outstanding instalments" value={result.quote.outstanding_instalments} />
                <Line label="Arrears" value={inr(result.quote.arrears)} />
                <Line label="GST on arrears" value={inr(result.quote.gst_amount)} />
                <Line label="Interest (9% simple)" value={inr(result.quote.interest)} />
                <Line label="Total revival amount" value={inr(result.quote.total_amount)} strong />
                <Line label="Medical questionnaire" value={result.quote.medical_required ? "Required" : "Not required"} />
                <Line label="Next due date" value={fmtDate(result.quote.next_due_date)} />
                <Line label="Policy status" value={result.revived ? "Issued (revived)" : "Lapsed"} />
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