import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import LogoUpload from "@/components/profile/LogoUpload";
import { saveProfile } from "@/lib/profile-fns";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, title: "Personal information", hint: "Who is administering the system" },
  { id: 2, title: "Company profile", hint: "Your organisation's details" },
  { id: 3, title: "Business configuration", hint: "Defaults used across the system" },
  { id: 4, title: "Review", hint: "Confirm and enter the workspace" },
];

function Field({ label, children, className }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-[11.5px] font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

export default function OnboardingWizard({ initialProfile }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const saveProfileFn = useServerFn(saveProfile);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: initialProfile?.full_name || user?.full_name || "",
    email: initialProfile?.email || user?.email || "",
    phone: initialProfile?.phone || "",
    designation: initialProfile?.designation || "",
    organization_name: initialProfile?.organization_name || "",
    organization_type: initialProfile?.organization_type || "Life Insurer",
    address: initialProfile?.address || "",
    city: initialProfile?.city || "",
    state: initialProfile?.state || "",
    pin_code: initialProfile?.pin_code || "",
    country: initialProfile?.country || "India",
    contact_number: initialProfile?.contact_number || "",
    company_email: initialProfile?.company_email || "",
    logo_url: initialProfile?.logo_url || "",
    currency: "INR",
    date_format: initialProfile?.date_format || "DD/MM/YYYY",
    financial_year: initialProfile?.financial_year || "April - March",
    default_frequency: initialProfile?.default_frequency || "YEARLY",
    default_grace_days: initialProfile?.default_grace_days ?? 30,
    gst_applicable: initialProfile?.gst_applicable ?? true,
  });

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const setValue = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const next = () => {
    if (step === 1 && (!form.full_name.trim() || !form.email.trim())) {
      toast.error("Full name and email are required.");
      return;
    }
    if (step === 2 && !form.organization_name.trim()) {
      toast.error("Organisation name is required.");
      return;
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const save = async () => {
    setSaving(true);
    try {
      await saveProfileFn({ data: { ...form, default_grace_days: Number(form.default_grace_days) || 30, onboarding_complete: true } });
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile saved. Welcome to PolicyFlow.");
      navigate({ to: "/" });
    } catch (error) {
      toast.error(error?.message || "The profile could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 lg:py-14">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-600">
            <ShieldCheck className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="font-heading text-[15px] font-bold text-foreground">PolicyFlow setup</p>
            <p className="text-[11.5px] text-muted-foreground">Four quick steps before your workspace opens</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <ol className="space-y-1">
            {STEPS.map((item) => (
              <li
                key={item.id}
                className={cn(
                  "rounded-lg px-3 py-2.5 transition-colors",
                  step === item.id ? "bg-card shadow-sm ring-1 ring-border" : "opacity-70",
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold",
                      step > item.id
                        ? "bg-emerald-500 text-white"
                        : step === item.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {step > item.id ? <Check className="h-3 w-3" /> : item.id}
                  </span>
                  <p className="text-[12.5px] font-semibold text-foreground">{item.title}</p>
                </div>
                <p className="ml-7 text-[10.5px] text-muted-foreground">{item.hint}</p>
              </li>
            ))}
          </ol>

          <Card className="p-5 lg:p-6">
            {step === 1 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name">
                  <Input value={form.full_name} onChange={set("full_name")} placeholder="Ananya Sharma" />
                </Field>
                <Field label="Email">
                  <Input type="email" value={form.email} onChange={set("email")} placeholder="you@company.com" />
                </Field>
                <Field label="Phone">
                  <Input value={form.phone} onChange={set("phone")} placeholder="+91 98765 43210" />
                </Field>
                <Field label="Designation">
                  <Input value={form.designation} onChange={set("designation")} placeholder="Underwriting Manager" />
                </Field>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Organisation name">
                  <Input value={form.organization_name} onChange={set("organization_name")} placeholder="Meridian Life Insurance" />
                </Field>
                <Field label="Organisation type">
                  <Select value={form.organization_type} onValueChange={setValue("organization_type")}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["Life Insurer", "Insurance Broker", "Agency", "Corporate", "Academic Institution", "Other"].map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Address" className="sm:col-span-2">
                  <Input value={form.address} onChange={set("address")} placeholder="Registered office address" />
                </Field>
                <Field label="City">
                  <Input value={form.city} onChange={set("city")} />
                </Field>
                <Field label="State">
                  <Input value={form.state} onChange={set("state")} />
                </Field>
                <Field label="PIN code">
                  <Input value={form.pin_code} onChange={set("pin_code")} />
                </Field>
                <Field label="Country">
                  <Input value={form.country} onChange={set("country")} />
                </Field>
                <Field label="Contact number">
                  <Input value={form.contact_number} onChange={set("contact_number")} />
                </Field>
                <Field label="Company email">
                  <Input type="email" value={form.company_email} onChange={set("company_email")} />
                </Field>
                <Field label="Company logo" className="sm:col-span-2">
                  <LogoUpload value={form.logo_url} onChange={setValue("logo_url")} />
                </Field>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Currency">
                  <Input value="INR — Indian Rupee" disabled />
                </Field>
                <Field label="Date format">
                  <Select value={form.date_format} onValueChange={setValue("date_format")}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"].map((f) => (
                        <SelectItem key={f} value={f}>
                          {f}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Financial year">
                  <Select value={form.financial_year} onValueChange={setValue("financial_year")}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["April - March", "January - December"].map((f) => (
                        <SelectItem key={f} value={f}>
                          {f}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Default premium frequency">
                  <Select value={form.default_frequency} onValueChange={setValue("default_frequency")}>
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
                <Field label="Default grace period (days)">
                  <Input
                    type="number"
                    value={form.default_grace_days}
                    onChange={set("default_grace_days")}
                    min={0}
                    max={90}
                  />
                </Field>
                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 sm:col-span-2">
                  <div>
                    <p className="text-[12.5px] font-medium text-foreground">GST configuration</p>
                    <p className="text-[10.5px] text-muted-foreground">
                      Term 18%, endowment 4.5% first year and 2.25% renewal
                    </p>
                  </div>
                  <Switch
                    checked={form.gst_applicable}
                    onCheckedChange={(checked) => setForm((prev) => ({ ...prev, gst_applicable: checked }))}
                  />
                </div>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="space-y-4">
                <div>
                  <p className="font-heading text-[13px] font-semibold text-foreground">Personal information</p>
                  <dl className="mt-2 grid gap-x-6 gap-y-1.5 text-[12px] sm:grid-cols-2">
                    <Row label="Name" value={form.full_name} />
                    <Row label="Email" value={form.email} />
                    <Row label="Phone" value={form.phone} />
                    <Row label="Designation" value={form.designation} />
                  </dl>
                </div>
                <div className="border-t border-border pt-4">
                  <p className="font-heading text-[13px] font-semibold text-foreground">Company profile</p>
                  <dl className="mt-2 grid gap-x-6 gap-y-1.5 text-[12px] sm:grid-cols-2">
                    <Row label="Organisation" value={form.organization_name} />
                    <Row label="Type" value={form.organization_type} />
                    <Row label="City / State" value={[form.city, form.state].filter(Boolean).join(", ")} />
                    <Row label="PIN code" value={form.pin_code} />
                    <Row label="Country" value={form.country} />
                    <Row label="Contact" value={form.contact_number} />
                    <Row label="Company email" value={form.company_email} />
                  </dl>
                </div>
                <div className="border-t border-border pt-4">
                  <p className="font-heading text-[13px] font-semibold text-foreground">Business configuration</p>
                  <dl className="mt-2 grid gap-x-6 gap-y-1.5 text-[12px] sm:grid-cols-2">
                    <Row label="Currency" value="INR" />
                    <Row label="Date format" value={form.date_format} />
                    <Row label="Financial year" value={form.financial_year} />
                    <Row label="Default frequency" value={form.default_frequency} />
                    <Row label="Grace period" value={`${form.default_grace_days} days`} />
                    <Row label="GST" value={form.gst_applicable ? "Applicable" : "Not applicable"} />
                  </dl>
                </div>
              </div>
            ) : null}

            <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
              <Button variant="ghost" size="sm" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1}>
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
              </Button>
              {step < 4 ? (
                <Button size="sm" onClick={next}>
                  Continue <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              ) : (
                <Button size="sm" onClick={save} disabled={saving}>
                  {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                  Save profile and continue
                </Button>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-3 border-b border-dashed border-border/70 py-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium text-foreground">{value || "—"}</dd>
    </div>
  );
}