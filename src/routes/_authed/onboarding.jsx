import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";
import { getProfile } from "@/lib/profile-fns";

export const Route = createFileRoute("/_authed/onboarding")({
  head: () => ({ meta: [{ title: "Set up your workspace — PolicyFlow" }] }),
  component: OnboardingPage,
});

function OnboardingPage() {
  const profileFn = useServerFn(getProfile);
  const { data, isLoading } = useQuery({ queryKey: ["profile"], queryFn: () => profileFn() });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }

  return <OnboardingWizard initialProfile={data?.profile} />;
}