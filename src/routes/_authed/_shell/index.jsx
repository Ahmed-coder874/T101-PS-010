import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import DashboardView from "@/components/dashboard/DashboardView";
import { getDashboard } from "@/lib/servicing-fns";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authed/_shell/")({
  head: () => ({ meta: [{ title: "Overview — PolicyFlow" }] }),
  component: OverviewPage,
});

function OverviewPage() {
  const dashboardFn = useServerFn(getDashboard);
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => dashboardFn(),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-[86px] rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[270px] rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return <DashboardView data={data} />;
}