import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CreditCard, Loader2, Receipt } from "lucide-react";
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
import { collectPremium, getPremiumDesk } from "@/lib/servicing-fns";
import { outstandingForPolicy } from "@/lib/policy-helpers";
import { frequencyOf, graceEndDate, gstRateFor } from "@/lib/insurance-rules";
import { fmtDate, inr, todayISO } from "@/lib/format";

export const Route = createFileRoute("/_authed/_shell/premium-collection")({
  head: () => ({ meta: [{ title: "Premium Collection — PolicyFlow" }] }),
  component: PremiumCollectionPage,
});

function PremiumCollectionPage() {
  const queryClient = useQueryClient();
  const deskFn = useServerFn(getPremiumDesk);
  const collectFn = useServerFn(collectPremium);

  const [policyId, setPolicyId] = useState("");
  const [paymentDate, setPaymentDate] = useState(todayISO());
  const [instalmentNumber, setInstalmentNumber] = useState("1");

  const { data, isLoading } = useQuery({ queryKey: ["premium-desk"], queryFn: () => deskFn() });
  const policies = data?.policies ?? [];
  const payments = data?.payments ?? [];
  const selected = policies.find((p) => p.id === policyId) || null;

  const preview = useMemo(() => {
    if (!selected) return null;
    const paid = Number(selected.instalments_paid) || 0;
    const policyYear = Math.floor(paid / frequencyOf(selected.premium_frequency).perYear) + 1;
    const gstRate = gstRateFor(selected.product, policyYear);
    const premium = Number(selected.instalment_premium) || 0;
    const gst = Math.round(premium * gstRate) / 100;
    return {
      policyYear,
      gstRate,
      premium,
      gst,
      total: Math.round((premium + gst) * 100) / 100,
      graceEnd: graceEndDate(selected.next_due_date, selected.premium_frequency),
      nextInstalment: paid + 1,
    };
  }, [selected]);

  const mutation = useMutation({
    mutationFn: (payload) => collectFn({ data: payload }),
    onSuccess: (res) => {
      toast.success(`Receipt ${res.receipt_number} posted for ${inr(res.amount)}`);
      setInstalmentNumber(String(Number(instalmentNumber) + 1));
      queryClient.invalidateQueries({ queryKey: ["premium-desk"] });
      queryClient.invalidateQueries({ queryKey: ["policies"] });
      queryClient.invalidateQueries({ queryKey: ["ledger"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => toast.error(error?.message || "The premium could not be posted."),
  });

  const onSelect = (id) => {
    setPolicyId(id);
    const policy = policies.find((p) => p.id === id);
    setInstalmentNumber(String((Number(policy?.instalments_paid) || 0) + 1));
  };

  const dues = policies
    .map((policy) => ({ policy, due: outstandingForPolicy(policy, todayISO()) }))
    .filter((row) => row.due.count > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Premium collection"
        description="Post instalments against the next outstanding obligation. Duplicate receipts are refused by the server."
      />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-muted-foreground" />
            <p className="font-heading text-[13px] font-semibold text-foreground">Post a premium</p>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : policies.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No serviceable policies"
              description="Issue a policy first, then premiums can be collected against it."
              compact
              action={
                <Button asChild size="sm" variant="outline">
                  <Link to="/policies">View policies</Link>
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              <div>
                <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Policy</Label>
                <Select value={policyId} onValueChange={onSelect}>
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
                  <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Payment date</Label>
                  <Input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
                </div>
                <div>
                  <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Instalment number</Label>
                  <Input
                    type="number"
                    min={1}
                    value={instalmentNumber}
                    onChange={(e) => setInstalmentNumber(e.target.value)}
                  />
                </div>
              </div>

              {selected && preview ? (
                <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12px] font-semibold text-foreground">
                      {selected.policy_number} · {selected.applicant_name}
                    </p>
                    <StatusBadge status={selected.status} />
                  </div>
                  <dl className="grid gap-x-4 gap-y-1 text-[11.5px] sm:grid-cols-2">
                    <Row label="Next due date" value={fmtDate(selected.next_due_date)} />
                    <Row label="Grace ends" value={fmtDate(preview.graceEnd)} />
                    <Row label="Instalment premium" value={inr(preview.premium)} />
                    <Row label={`GST (${preview.gstRate}%, year ${preview.policyYear})`} value={inr(preview.gst)} />
                    <Row label="Total payable" value={inr(preview.total)} strong />
                    <Row
                      label="Instalments paid"
                      value={`${selected.instalments_paid}/${selected.total_instalments}`}
                    />
                  </dl>
                </div>
              ) : null}

              <Button
                className="w-full gap-1.5"
                disabled={!selected || mutation.isPending}
                onClick={() =>
                  mutation.mutate({
                    policyId,
                    paymentDate,
                    instalmentNumber: Number(instalmentNumber),
                  })
                }
              >
                {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Receipt className="h-4 w-4" />}
                Post premium receipt
              </Button>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <p className="font-heading text-[13px] font-semibold text-foreground">Outstanding premium</p>
          <p className="mb-3 text-[11px] text-muted-foreground">Instalments already due but not receipted.</p>
          {dues.length === 0 ? (
            <EmptyState icon={Receipt} title="Nothing outstanding" description="Every due instalment has been received." compact />
          ) : (
            <ul className="divide-y divide-border/70">
              {dues.map(({ policy, due }) => (
                <li key={policy.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-foreground">{policy.policy_number}</p>
                    <p className="text-[10.5px] text-muted-foreground">
                      {due.count} instalment(s) · due {fmtDate(policy.next_due_date)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="pf-num text-[12px] font-semibold text-foreground">{inr(due.amount)}</p>
                    <StatusBadge status={policy.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-border px-4 py-3">
          <p className="font-heading text-[13px] font-semibold text-foreground">Recent receipts</p>
        </div>
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : payments.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No premium received yet"
            description="Receipts appear here as soon as an instalment is posted."
            compact
            className="m-4"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-[11px] uppercase tracking-wide">Receipt</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Policy</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Applicant</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Date</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Instalment</TableHead>
                <TableHead className="text-right text-[11px] uppercase tracking-wide">Premium</TableHead>
                <TableHead className="text-right text-[11px] uppercase tracking-wide">GST</TableHead>
                <TableHead className="text-right text-[11px] uppercase tracking-wide">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="pf-num text-[11.5px]">{payment.receipt_number}</TableCell>
                  <TableCell className="pf-num text-[11.5px]">{payment.policy_number}</TableCell>
                  <TableCell className="text-[12px]">{payment.applicant_name}</TableCell>
                  <TableCell className="text-[11.5px] text-muted-foreground">{fmtDate(payment.payment_date)}</TableCell>
                  <TableCell className="text-[11.5px]">
                    {payment.instalment_number} <span className="text-muted-foreground">· yr {payment.policy_year}</span>
                  </TableCell>
                  <TableCell className="pf-num text-right text-[11.5px]">{inr(payment.premium_amount)}</TableCell>
                  <TableCell className="pf-num text-right text-[11.5px] text-muted-foreground">
                    {inr(payment.gst_amount)}
                  </TableCell>
                  <TableCell className="pf-num text-right text-[11.5px] font-semibold">{inr(payment.total_amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

function Row({ label, value, strong }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`pf-num text-right ${strong ? "font-semibold text-foreground" : "text-foreground"}`}>{value}</dd>
    </>
  );
}