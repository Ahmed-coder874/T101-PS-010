import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { LogOut, Moon, Save, Sun, BookOpen, Loader2 } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RULE_BOOK } from "@/lib/insurance-rules";
import { getProfile, saveProfile } from "@/lib/profile-fns";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_shell/settings")({
  head: () => ({ meta: [{ title: "Settings — PolicyFlow" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const profileFn = useServerFn(getProfile);
  const saveFn = useServerFn(saveProfile);
  const { data, isLoading } = useQuery({ queryKey: ["profile"], queryFn: () => profileFn() });
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (data?.profile) setForm(data.profile);
  }, [data]);

  const mutation = useMutation({
    mutationFn: (payload) => saveFn({ data: payload }),
    onSuccess: () => {
      toast.success("Preferences saved");
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (error) => toast.error(error?.message || "The preferences could not be saved."),
  });

  const save = () => {
    mutation.mutate({
      ...form,
      full_name: form.full_name || user?.full_name || "PolicyFlow user",
      organization_name: form.organization_name || "My organisation",
      onboarding_complete: true,
      default_grace_days: Number(form.default_grace_days) || 30,
    });
  };

  return (
    <div>
      <PageHeader title="Settings" description="Appearance, underwriting defaults and your session." />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <p className="font-heading text-[13px] font-semibold text-foreground">Appearance</p>
          <p className="mb-4 text-[11.5px] text-muted-foreground">Applies to the whole workspace immediately.</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { key: "light", label: "Light", icon: Sun },
              { key: "dark", label: "Dark", icon: Moon },
            ].map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.key}
                  onClick={() => setTheme(option.key)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-[12.5px] font-medium transition-colors",
                    theme === option.key
                      ? "border-primary bg-primary/5 text-foreground"
                      : "border-border text-muted-foreground hover:bg-muted/50",
                  )}
                >
                  <Icon className="h-4 w-4" /> {option.label}
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <p className="font-heading text-[13px] font-semibold text-foreground">Session</p>
          <p className="mb-4 text-[11.5px] text-muted-foreground">
            Signed in as {user?.email || "—"}. Signing out clears the session on this device.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={async () => {
              await logout();
              navigate({ to: "/login" });
            }}
          >
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
        </Card>

        <Card className="p-5">
          <p className="font-heading text-[13px] font-semibold text-foreground">Business defaults</p>
          <p className="mb-4 text-[11.5px] text-muted-foreground">Used as the default values when registering new business.</p>
          {isLoading || !form ? (
            <div className="space-y-2">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Date format</Label>
                <Select
                  value={form.date_format || "DD/MM/YYYY"}
                  onValueChange={(v) => setForm({ ...form, date_format: v })}
                >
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
              </div>
              <div>
                <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Default premium frequency</Label>
                <Select
                  value={form.default_frequency || "YEARLY"}
                  onValueChange={(v) => setForm({ ...form, default_frequency: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="YEARLY">Yearly</SelectItem>
                    <SelectItem value="HALF_YEARLY">Half-Yearly</SelectItem>
                    <SelectItem value="MONTHLY">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1.5 block text-[11.5px] text-muted-foreground">Default grace period (days)</Label>
                <Input
                  type="number"
                  min={0}
                  max={90}
                  value={form.default_grace_days ?? 30}
                  onChange={(e) => setForm({ ...form, default_grace_days: e.target.value })}
                />
              </div>
              <Button size="sm" className="gap-1.5" onClick={save} disabled={mutation.isPending}>
                {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save preferences
              </Button>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-1 flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-muted-foreground" />
            <p className="font-heading text-[13px] font-semibold text-foreground">Business rule book</p>
          </div>
          <p className="mb-3 text-[11.5px] text-muted-foreground">
            Every decision records the rule IDs applied. This is the reference used by the engine.
          </p>
          <div className="pf-scroll max-h-[320px] space-y-2 overflow-y-auto pr-1">
            {RULE_BOOK.map((rule) => (
              <div key={rule.id} className="rounded-lg border border-border px-3 py-2">
                <p className="text-[11.5px] font-semibold text-foreground">
                  <span className="pf-num mr-1.5 rounded bg-muted px-1 py-0.5 text-[10px]">{rule.id}</span>
                  {rule.title}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{rule.detail}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}