import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Download, Loader2, BarChart3 } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getReport } from "@/lib/servicing-fns";
import { downloadCsv } from "@/lib/format";

export const Route = createFileRoute("/_authed/_shell/reports")({
  head: () => ({ meta: [{ title: "Reports & Analytics — PolicyFlow" }] }),
  component: ReportsPage,
});

const REPORTS = [
  { type: "underwriting", title: "Underwriting decisions", description: "Every decision with ages, premium and applicable rule IDs." },
  { type: "policies", title: "Issued policies", description: "The full policy register with product, term and status." },
  { type: "premium", title: "Premium collections", description: "Receipt-wise premium, GST and total collected." },
  { type: "outstanding", title: "Outstanding premiums", description: "Instalments already due but not yet receipted." },
  { type: "lapsed", title: "Lapsed policies", description: "Policies lapsed for non-payment with their lapse date." },
  { type: "paid_up", title: "Paid-up policies", description: "Paid-up sum assured derived from instalments paid." },
  { type: "revivals", title: "Revivals", description: "Arrears, interest and the outcome of each revival request." },
  { type: "surrenders", title: "Surrenders", description: "Guaranteed surrender values and final payouts." },
  { type: "claims", title: "Death claims", description: "Cause, status at death, decision and net settlement." },
];

function ReportsPage() {
  const reportFn = useServerFn(getReport);
  const [busy, setBusy] = useState("");

  const download = async (report) => {
    setBusy(report.type);
    try {
      const data = await reportFn({ data: { type: report.type } });
      if (!data.rows || data.rows.length === 0) {
        toast.info(`${data.title}: no records to export yet.`);
        return;
      }
      downloadCsv(`${report.type}-report-${new Date().toISOString().slice(0, 10)}.csv`, [data.headers, ...data.rows]);
      toast.success(`${data.rows.length} row(s) exported`);
    } catch (error) {
      toast.error(error?.message || "The report could not be generated.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div>
      <PageHeader
        title="Reports and analytics"
        description="Every export is generated from your own database records. Empty modules export nothing rather than placeholder rows."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {REPORTS.map((report) => (
          <Card key={report.type} className="flex flex-col justify-between p-4">
            <div>
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-primary/8 text-primary">
                <BarChart3 className="h-4 w-4" />
              </div>
              <p className="font-heading text-[13px] font-semibold text-foreground">{report.title}</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{report.description}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 w-full gap-1.5"
              disabled={busy === report.type}
              onClick={() => download(report)}
            >
              {busy === report.type ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Download CSV
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}