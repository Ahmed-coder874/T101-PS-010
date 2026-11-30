import { Outlet, useRouterState } from "@tanstack/react-router";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import { NAV_SECTIONS } from "@/lib/nav";

function currentNav(pathname) {
  for (const section of NAV_SECTIONS) {
    for (const item of section.items) {
      if (item.to === "/" ? pathname === "/" : pathname === item.to || pathname.startsWith(`${item.to}/`)) {
        return item;
      }
    }
  }
  return { label: "PolicyFlow" };
}

const SUBTITLES = {
  "/": "Portfolio health across proposals, policies and premium",
  "/proposals": "Register and track new business proposals",
  "/underwriting": "Rule-based risk assessment and premium rating",
  "/policies": "Issued contracts and their lifecycle",
  "/premium-collection": "Post instalments and monitor dues",
  "/ledger": "Chronological financial audit trail",
  "/revival": "Restore lapsed policies with arrears and interest",
  "/surrender": "Guaranteed surrender values for endowment plans",
  "/claims": "Death claim adjudication and settlement",
  "/reports": "Downloadable operational and financial reports",
  "/company-profile": "Your organisation and business configuration",
  "/settings": "Preferences, appearance and session",
};

export default function AppShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const nav = currentNav(pathname);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="lg:pl-[264px]">
        <Topbar title={nav.label} subtitle={SUBTITLES[nav.to] || SUBTITLES["/"]} />
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}