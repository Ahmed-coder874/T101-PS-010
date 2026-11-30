import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, Search, X } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getLedger } from "@/lib/servicing-fns";
import { fmtDate, inr } from "@/lib/format";

export const Route = createFileRoute("/_authed/_shell/ledger")({
  head: () => ({ meta: [{ title: "Policy Ledger — PolicyFlow" }] }),
  component: LedgerPage,
});

const EVENTS = ["ISSUE", "PREMIUM", "GRACE_START", "LAPSE", "PAID_UP", "REVIVAL", "SURRENDER", "DEATH_CLAIM", "MATURITY"];
const DEFAULT_FILTERS = { search: "", event: "ALL" };

function LedgerPage() {
  const ledgerFn = useServerFn(getLedger);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const { data, isLoading } = useQuery({
    queryKey: ["ledger", filters],
    queryFn: () => ledgerFn({ data: filters }),
  });

  const entries = data?.entries ?? [];
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);

  return (
    <div>
      <PageHeader
        title="Policy ledger"
        description="Chronological, append-only record of every financial posting. Entries cannot be edited or deleted from the application."
      />

      <Card className="mb-4 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search policy number, applicant or narration"
              className="h-9 pl-8 text-[12.5px]"
            />
          </div>
          <Select value={filters.event} onValueChange={(v) => setFilters({ ...filters, event: v })}>
            <SelectTrigger className="h-9 w-[190px] text-[12.5px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All events</SelectItem>
              {EVENTS.map((event) => (
                <SelectItem key={event} value={event}>
                  {event.replaceAll("_", " ").toLowerCase()}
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
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={hasFilters ? "No postings match these filters" : "The ledger is empty"}
            description={
              hasFilters
                ? "Try a different event or search term."
                : "Postings are created automatically when a policy is issued, a premium is received or a servicing event is settled."
            }
            className="m-4"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-[11px] uppercase tracking-wide">Posting date</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Policy</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Event</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Instalment</TableHead>
                <TableHead className="text-right text-[11px] uppercase tracking-wide">Premium</TableHead>
                <TableHead className="text-right text-[11px] uppercase tracking-wide">GST</TableHead>
                <TableHead className="text-right text-[11px] uppercase tracking-wide">Interest</TableHead>
                <TableHead className="text-right text-[11px] uppercase tracking-wide">Amount</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">State after</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="text-[11.5px] text-muted-foreground">{fmtDate(entry.posting_date)}</TableCell>
                  <TableCell className="pf-num text-[11.5px] font-medium">{entry.policy_number}</TableCell>
                  <TableCell>
                    <StatusBadge status={entry.event} />
                  </TableCell>
                  <TableCell className="text-[11.5px] text-muted-foreground">{entry.instalment_number || "—"}</TableCell>
                  <TableCell className="pf-num text-right text-[11.5px]">
                    {Number(entry.premium) ? inr(entry.premium) : "—"}
                  </TableCell>
                  <TableCell className="pf-num text-right text-[11.5px] text-muted-foreground">
                    {Number(entry.gst) ? inr(entry.gst) : "—"}
                  </TableCell>
                  <TableCell className="pf-num text-right text-[11.5px] text-muted-foreground">
                    {Number(entry.interest) ? inr(entry.interest) : "—"}
                  </TableCell>
                  <TableCell className="pf-num text-right text-[11.5px] font-semibold">
                    {Number(entry.amount) ? inr(entry.amount) : "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={entry.state_after} />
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