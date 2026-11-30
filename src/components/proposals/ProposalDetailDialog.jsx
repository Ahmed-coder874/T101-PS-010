import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import StatusBadge from "@/components/common/StatusBadge";
import { fmtDate, inr, num, PRODUCT_LABEL, FREQUENCY_LABEL } from "@/lib/format";

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-dashed border-border/70 py-1.5">
      <dt className="text-[11.5px] text-muted-foreground">{label}</dt>
      <dd className="text-right text-[12px] font-medium text-foreground">{value || "—"}</dd>
    </div>
  );
}

export default function ProposalDetailDialog({ open, onOpenChange, proposal }) {
  if (!proposal) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {proposal.proposal_number}
            <StatusBadge status={proposal.status} />
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-x-8 gap-y-0 sm:grid-cols-2">
          <Row label="Applicant" value={proposal.applicant_name} />
          <Row label="Gender" value={proposal.gender === "FEMALE" ? "Female" : "Male"} />
          <Row label="Date of birth" value={fmtDate(proposal.date_of_birth)} />
          <Row label="Proposal date" value={fmtDate(proposal.proposal_date)} />
          <Row label="Annual income" value={inr(proposal.annual_income)} />
          <Row label="Product" value={PRODUCT_LABEL[proposal.product]} />
          <Row label="Sum assured" value={inr(proposal.sum_assured)} />
          <Row label="Policy term" value={`${proposal.policy_term} years`} />
          <Row label="Premium frequency" value={FREQUENCY_LABEL[proposal.premium_frequency]} />
          <Row label="BMI" value={num(proposal.bmi)} />
          <Row label="Occupation" value={proposal.occupation} />
          <Row label="Occupation class" value={proposal.occupation_class} />
          <Row label="Smoker" value={proposal.smoker ? "Yes" : "No"} />
          <Row label="Hypertension" value={proposal.hypertension ? "Yes" : "No"} />
          <Row label="Pending medical test" value={proposal.pending_medical_test ? "Yes" : "No"} />
          <Row label="Medical completed" value={proposal.medical_completed ? "Yes" : "No"} />
        </div>
        {proposal.remarks ? (
          <div className="mt-3 rounded-lg bg-muted/50 px-3 py-2 text-[12px] text-muted-foreground">
            {proposal.remarks}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}