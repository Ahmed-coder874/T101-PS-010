import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { FilePlus2, FileText, MoreHorizontal, Pencil, Play, Search, Trash2, Eye, X } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import ProposalFormDialog from "@/components/proposals/ProposalFormDialog";
import ProposalDetailDialog from "@/components/proposals/ProposalDetailDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { createProposal, deleteProposal, listProposals, runUnderwriting, updateProposal } from "@/lib/policy-fns";
import { fmtDate, FREQUENCY_LABEL, inr, PRODUCT_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_authed/_shell/proposals")({
  head: () => ({ meta: [{ title: "Proposals — PolicyFlow" }] }),
  component: ProposalsPage,
});

const DEFAULT_FILTERS = { search: "", product: "ALL", status: "ALL", from: "", to: "" };

function ProposalsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const listFn = useServerFn(listProposals);
  const createFn = useServerFn(createProposal);
  const updateFn = useServerFn(updateProposal);
  const deleteFn = useServerFn(deleteProposal);
  const underwriteFn = useServerFn(runUnderwriting);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["proposals", filters],
    queryFn: () => listFn({ data: filters }),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["proposals"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["underwriting"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editing ? updateFn({ data: { ...payload, id: editing.id } }) : createFn({ data: payload }),
    onSuccess: (res) => {
      toast.success(editing ? "Proposal updated" : `Proposal ${res.proposal.proposal_number} registered`);
      setFormOpen(false);
      setEditing(null);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "The proposal could not be saved."),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Proposal deleted");
      setDeleting(null);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "The proposal could not be deleted."),
  });

  const underwriteMutation = useMutation({
    mutationFn: (id) => underwriteFn({ data: { proposalId: id } }),
    onSuccess: (res) => {
      toast.success(`Underwriting complete: ${res.result.decision.replaceAll("_", " ").toLowerCase()}`);
      refresh();
      navigate({ to: "/underwriting" });
    },
    onError: (error) => toast.error(error?.message || "Underwriting could not be completed."),
  });

  const proposals = data?.proposals ?? [];
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);

  return (
    <div>
      <PageHeader
        title="Proposals"
        description="Register new business and track every proposal until it is issued or declined."
        actions={
          <Button
            size="sm"
            className="gap-1.5"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <FilePlus2 className="h-4 w-4" /> New proposal
          </Button>
        }
      />

      <Card className="mb-4 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search applicant, proposal number or occupation"
              className="h-9 pl-8 text-[12.5px]"
            />
          </div>
          <Select value={filters.product} onValueChange={(v) => setFilters({ ...filters, product: v })}>
            <SelectTrigger className="h-9 w-[140px] text-[12.5px]">
              <SelectValue placeholder="Product" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All products</SelectItem>
              <SelectItem value="TERM">Term</SelectItem>
              <SelectItem value="ENDOWMENT">Endowment</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
            <SelectTrigger className="h-9 w-[170px] text-[12.5px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="ACCEPT">Accepted</SelectItem>
              <SelectItem value="ACCEPT_WITH_LOADING">Accepted with loading</SelectItem>
              <SelectItem value="POSTPONE">Postponed</SelectItem>
              <SelectItem value="DECLINE">Declined</SelectItem>
              <SelectItem value="ISSUED">Issued</SelectItem>
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
            className="h-9 w-[148px] text-[12px]"
            aria-label="From date"
          />
          <Input
            type="date"
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
            className="h-9 w-[148px] text-[12px]"
            aria-label="To date"
          />
          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={() => setFilters(DEFAULT_FILTERS)} className="h-9 gap-1">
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
        ) : proposals.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={hasFilters ? "No proposals match these filters" : "No proposals yet"}
            description={
              hasFilters
                ? "Try a different search term, product or date range."
                : "Register your first proposal to begin underwriting and policy issuance."
            }
            action={
              hasFilters ? (
                <Button variant="outline" size="sm" onClick={() => setFilters(DEFAULT_FILTERS)}>
                  Clear filters
                </Button>
              ) : (
                <Button size="sm" onClick={() => setFormOpen(true)}>
                  Register a proposal
                </Button>
              )
            }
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
                <TableHead className="text-[11px] uppercase tracking-wide">Term</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Frequency</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Date</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {proposals.map((proposal) => (
                <TableRow key={proposal.id}>
                  <TableCell className="pf-num text-[12px] font-medium">{proposal.proposal_number}</TableCell>
                  <TableCell className="text-[12.5px] font-medium">{proposal.applicant_name}</TableCell>
                  <TableCell className="text-[12px] text-muted-foreground">{PRODUCT_LABEL[proposal.product]}</TableCell>
                  <TableCell className="pf-num text-right text-[12px]">{inr(proposal.sum_assured)}</TableCell>
                  <TableCell className="text-[12px] text-muted-foreground">{proposal.policy_term} yr</TableCell>
                  <TableCell className="text-[12px] text-muted-foreground">
                    {FREQUENCY_LABEL[proposal.premium_frequency]}
                  </TableCell>
                  <TableCell className="text-[12px] text-muted-foreground">{fmtDate(proposal.proposal_date)}</TableCell>
                  <TableCell>
                    <StatusBadge status={proposal.status} />
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setViewing(proposal)}>
                          <Eye className="mr-2 h-4 w-4" /> View details
                        </DropdownMenuItem>
                        {proposal.status !== "ISSUED" ? (
                          <>
                            <DropdownMenuItem
                              onClick={() => {
                                setEditing(proposal);
                                setFormOpen(true);
                              }}
                            >
                              <Pencil className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => underwriteMutation.mutate(proposal.id)}>
                              <Play className="mr-2 h-4 w-4" /> Run underwriting
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => setDeleting(proposal)}>
                              <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <ProposalFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        initial={editing}
        saving={saveMutation.isPending}
        onSubmit={(payload) => saveMutation.mutate(payload)}
      />

      <ProposalDetailDialog open={Boolean(viewing)} onOpenChange={() => setViewing(null)} proposal={viewing} />

      <AlertDialog open={Boolean(deleting)} onOpenChange={() => setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this proposal?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.proposal_number} for {deleting?.applicant_name} will be permanently removed together with its
              underwriting result. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteMutation.mutate(deleting.id)}
            >
              Delete proposal
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}