import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eye, ScrollText, Search, X } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listPolicies } from "@/lib/policy-fns";
import { fmtDate, inr, PRODUCT_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_authed/_shell/policies/")({
  head: () => ({ meta: [{ title: "Policies — PolicyFlow" }] }),
  component: PoliciesPage,
});

const DEFAULT_FILTERS = { search: "", product: "ALL", status: "ALL" };

function PoliciesPage() {
  const navigate = useNavigate();
  const listFn = useServerFn(listPolicies);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const { data, isLoading } = useQuery({
    queryKey: ["policies", filters],
    queryFn: () => listFn({ data: filters }),
  });

  const policies = data?.policies ?? [];
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);

  return (
    <div>
      <PageHeader
        title="Policies"
        description="Issued contracts with their live status, next due date and premium progress."
      />

      <Card className="mb-4 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search policy number or applicant"
              className="h-9 pl-8 text-[12.5px]"
            />
          </div>
          <Select value={filters.product} onValueChange={(v) => setFilters({ ...filters, product: v })}>
            <SelectTrigger className="h-9 w-[140px] text-[12.5px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All products</SelectItem>
              <SelectItem value="TERM">Term</SelectItem>
              <SelectItem value="ENDOWMENT">Endowment</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
            <SelectTrigger className="h-9 w-[170px] text-[12.5px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              {["ISSUED", "IN_GRACE", "LAPSED", "PAID_UP", "REVIVED", "SURRENDERED", "CLAIMED", "MATURED"].map((s) => (
                <SelectItem key={s} value={s}>
                  {s.replaceAll("_", " ").toLowerCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hasFilters ? (
            <Button variant="ghost" size="sm" className="h-9 gap-1" onClick={() => setFilters(DEFAULT_FILTERS)}>
              <X className="h-3.5 w-3.5" /> Reset
            </Button>
          ) : null}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : policies.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title={hasFilters ? "No policies match these filters" : "No policies issued yet"}
            description={
              hasFilters
                ? "Adjust the search or filters to see other policies."
                : "Issue a policy from an accepted proposal to start the servicing lifecycle."
            }
            action={
              hasFilters ? (
                <Button variant="outline" size="sm" onClick={() => setFilters(DEFAULT_FILTERS)}>
                  Clear filters
                </Button>
              ) : (
                <Button size="sm" onClick={() => navigate({ to: "/underwriting" })}>
                  Go to underwriting
                </Button>
              )
            }
            className="m-4"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-[11px] uppercase tracking-wide">Policy</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Applicant</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Product</TableHead>
                <TableHead className="text-right text-[11px] uppercase tracking-wide">Sum assured</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Next due</TableHead>
                <TableHead className="text-right text-[11px] uppercase tracking-wide">Instalments</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {policies.map((policy) => (
                <TableRow
                  key={policy.id}
                  className="cursor-pointer"
                  onClick={() => navigate({ to: "/policies/$policyId", params: { policyId: policy.id } })}
                >
                  <TableCell className="pf-num text-[12px] font-medium">{policy.policy_number}</TableCell>
                  <TableCell className="text-[12.5px] font-medium">{policy.applicant_name}</TableCell>
                  <TableCell className="text-[12px] text-muted-foreground">{PRODUCT_LABEL[policy.product]}</TableCell>
                  <TableCell className="pf-num text-right text-[12px]">{inr(policy.sum_assured)}</TableCell>
                  <TableCell>
                    <StatusBadge status={policy.status} />
                  </TableCell>
                  <TableCell className="text-[12px] text-muted-foreground">
                    {["SURRENDERED", "CLAIMED", "MATURED"].includes(policy.status) ? "—" : fmtDate(policy.next_due_date)}
                  </TableCell>
                  <TableCell className="pf-num text-right text-[12px]">
                    {policy.instalments_paid}/{policy.total_instalments}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}