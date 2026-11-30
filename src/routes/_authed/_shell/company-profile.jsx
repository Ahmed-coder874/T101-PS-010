import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Building2, Loader2, Save } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import LogoUpload from "@/components/profile/LogoUpload";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getProfile, saveProfile } from "@/lib/profile-fns";

export const Route = createFileRoute("/_authed/_shell/company-profile")({
  head: () => ({ meta: [{ title: "Company Profile — PolicyFlow" }] }),
  component: CompanyProfilePage,
});

function Field({ label, children, className }) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function CompanyProfilePage() {
  const queryClient = useQueryClient();
  const profileFn = useServerFn(getProfile);
  const saveFn = useServerFn(saveProfile);
  const { data, isLoading } = useQuery({ queryKey: ["profile"], queryFn: () => profileFn() });
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (data?.profile) {
      setForm({
        ...data.profile,
        default_grace_days: data.profile.default_grace_days ?? 30,
      });
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: (payload) => saveFn({ data: { ...payload, onboarding_complete: true } }),
    onSuccess: () => {
      toast.success("Company profile saved");
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (error) => toast.error(error?.message || "The profile could not be saved."),
  });

  if (isLoading || !form) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const setValue = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div>
      <PageHeader
        title="Company profile"
        description="Your organisation's details and the business defaults applied across PolicyFlow."
        actions={
          <Button
            size="sm"
            className="gap-1.5"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(form)}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save changes
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <p className="font-heading text-[13px] font-semibold text-foreground">Organisation</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Organisation name" className="sm:col-span-2">
              <Input value={form.organization_name || ""} onChange={set("organization_name")} />
            </Field>
            <Field label="Organisation type">
              <Select value={form.organization_type || "Life Insurer"} onValueChange={setValue("organization_type")}>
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
            <Field label="Contact number">
              <Input value={form.contact_number || ""} onChange={set("contact_number")} />
            </Field>
            <Field label="Company email" className="sm:col-span-2">
              <Input type="email" value={form.company_email || ""} onChange={set("company_email")} />
            </Field>
            <Field label="Address" className="sm:col-span-2">
              <Input value={form.address || ""} onChange={set("address")} />
            </Field>
            <Field label="City">
              <Input value={form.city || ""} onChange={set("city")} />
            </Field>
            <Field label="State">
              <Input value={form.state || ""} onChange={set("state")} />
            </Field>
            <Field label="PIN code">
              <Input value={form.pin_code || ""} onChange={set("pin_code")} />
            </Field>
            <Field label="Country">
              <Input value={form.country || ""} onChange={set("country")} />
            </Field>
            <Field label="Company logo" className="sm:col-span-2">
              <LogoUpload value={form.logo_url} onChange={setValue("logo_url")} />
            </Field>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="mb-4 font-heading text-[13px] font-semibold text-foreground">Primary contact</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name">
                <Input value={form.full_name || ""} onChange={set("full_name")} />
              </Field>
              <Field label="Designation">
                <Input value={form.designation || ""} onChange={set("designation")} />
              </Field>
              <Field label="Email">
                <Input type="email" value={form.email || ""} onChange={set("email")} />
              </Field>
              <Field label="Phone">
                <Input value={form.phone || ""} onChange={set("phone")} />
              </Field>
            </div>
          </Card>

          <Card className="p-5">
            <p className="mb-4 font-heading text-[13px] font-semibold text-foreground">Business configuration</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Currency">
                <Input value="INR — Indian Rupee" disabled />
              </Field>
              <Field label="Date format">
                <Select value={form.date_format || "DD/MM/YYYY"} onValueChange={setValue("date_format")}>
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
                <Select value={form.financial_year || "April - March"} onValueChange={setValue("financial_year")}>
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
              <Field label="Default frequency">
                <Select value={form.default_frequency || "YEARLY"} onValueChange={setValue("default_frequency")}>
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
                  value={form.default_grace_days ?? 30}
                  onChange={set("default_grace_days")}
                  min={0}
                  max={90}
                />
              </Field>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 sm:col-span-2">
                <div>
                  <p className="text-[12px] font-medium text-foreground">GST applicable</p>
                  <p className="text-[10.5px] text-muted-foreground">Applied automatically at issuance and collection</p>
                </div>
                <Switch
                  checked={form.gst_applicable ?? true}
                  onCheckedChange={(checked) => setForm((prev) => ({ ...prev, gst_applicable: checked }))}
                />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}