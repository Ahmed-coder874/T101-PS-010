import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import AppShell from "@/components/layout/AppShell";
import { getProfile } from "@/lib/profile-fns";

export const Route = createFileRoute("/_authed/_shell")({
  component: ShellRoute,
});

function ShellRoute() {
  const profileFn = useServerFn(getProfile);
  const { data, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: () => profileFn(),
    staleTime: 30000,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }

  if (data && !data.profile?.onboarding_complete) {
    return <Navigate to="/onboarding" />;
  }

  return <AppShell />;
}