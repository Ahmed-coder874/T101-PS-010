import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { todayISO } from "@/lib/format";

export const EMPTY_PROPOSAL = {
  proposal_date: todayISO(),
  applicant_name: "",
  gender: "MALE",
  date_of_birth: "",
  annual_income: "",
  product: "TERM",
  sum_assured: "",
  policy_term: "20",
  premium_frequency: "YEARLY",
  smoker: false,
  bmi: "24",
  occupation: "",
  occupation_class: "1",
  hypertension: false,
  pending_medical_test: false,
  medical_completed: false,
  remarks: "",
};

function Field({ label, children, className }) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

export default function ProposalFormDialog({ open, onOpenChange, initial, onSubmit, saving }) {
  const [form, setForm] = useState(EMPTY_PROPOSAL);

  useEffect(() => {
    if (open) {
      setForm(
        initial
          ? {
              ...EMPTY_PROPOSAL,
              ...initial,
              annual_income: String(initial.annual_income ?? ""),
              sum_assured: String(initial.sum_assured ?? ""),
              policy_term: String(initial.policy_term ?? ""),
              bmi: String(initial.bmi ?? ""),
            }
          : { ...EMPTY_PROPOSAL, proposal_date: todayISO() },
      );
    }
  }, [open, initial]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const setValue = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));
  const toggle = (key) => (checked) => setForm((prev) => ({ ...prev, [key]: checked }));

  const submit = () => {
    if (!form.applicant_name.trim()) return toast.error("Applicant name is required.");
    if (!form.date_of_birth) return toast.error("Date of birth is required.");
    if (!form.annual_income) return toast.error("Annual income is required.");
    if (!form.sum_assured) return toast.error("Sum assured is required.");
    onSubmit(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit proposal" : "New proposal"}</DialogTitle>
          <DialogDescription>
            Register the applicant's details. Underwriting is run separately so no proposal is approved automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Proposal date">
            <Input type="date" value={form.proposal_date} onChange={set("proposal_date")} />
          </Field>
          <Field label="Applicant name">
            <Input value={form.applicant_name} onChange={set("applicant_name")} placeholder="Rohan Mehta" />
          </Field>
          <Field label="Gender">
            <Select value={form.gender} onValueChange={setValue("gender")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MALE">Male</SelectItem>
                <SelectItem value="FEMALE">Female</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Date of birth">
            <Input type="date" value={form.date_of_birth} onChange={set("date_of_birth")} />
          </Field>
          <Field label="Annual income (₹)">
            <Input type="number" value={form.annual_income} onChange={set("annual_income")} placeholder="1200000" />
          </Field>
          <Field label="Insurance product">
            <Select value={form.product} onValueChange={setValue("product")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TERM">Term</SelectItem>
                <SelectItem value="ENDOWMENT">Endowment</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Sum assured (₹)">
            <Input type="number" value={form.sum_assured} onChange={set("sum_assured")} placeholder="5000000" />
          </Field>
          <Field label="Policy term (years)">
            <Input type="number" value={form.policy_term} onChange={set("policy_term")} min={1} max={60} />
          </Field>
          <Field label="Premium frequency">
            <Select value={form.premium_frequency} onValueChange={setValue("premium_frequency")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="YEARLY">Yearly</SelectItem>
                <SelectItem value="HALF_YEARLY">Half-Yearly</SelectItem>
                <SelectItem value="MONTHLY">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="BMI">
            <Input type="number" step="0.1" value={form.bmi} onChange={set("bmi")} />
          </Field>
          <Field label="Occupation">
            <Input value={form.occupation} onChange={set("occupation")} placeholder="Software engineer" />
          </Field>
          <Field label="Occupation class">
            <Select value={form.occupation_class} onValueChange={setValue("occupation_class")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Class 1 — standard</SelectItem>
                <SelectItem value="2">Class 2 — ₹2 per ₹1,000</SelectItem>
                <SelectItem value="3">Class 3 — ₹5 per ₹1,000</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <ToggleRow label="Smoker" checked={form.smoker} onChange={toggle("smoker")} />
          <ToggleRow label="Hypertension" checked={form.hypertension} onChange={toggle("hypertension")} />
          <ToggleRow
            label="Pending medical test"
            checked={form.pending_medical_test}
            onChange={toggle("pending_medical_test")}
          />
          <ToggleRow
            label="Medical completed"
            checked={form.medical_completed}
            onChange={toggle("medical_completed")}
          />
        </div>

        <Field label="Remarks">
          <Input value={form.remarks} onChange={set("remarks")} placeholder="Optional notes for the underwriter" />
        </Field>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
            {initial ? "Save changes" : "Register proposal"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
      <span className="text-[12px] text-foreground">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}