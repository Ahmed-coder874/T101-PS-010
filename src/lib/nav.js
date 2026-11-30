import {
  LayoutDashboard,
  FileText,
  ShieldCheck,
  ScrollText,
  CreditCard,
  BookOpen,
  RotateCcw,
  HandCoins,
  HeartPulse,
  BarChart3,
  Building2,
  Settings,
} from "lucide-react";

export const NAV_SECTIONS = [
  {
    label: "Workspace",
    items: [{ label: "Overview", to: "/", icon: LayoutDashboard }],
  },
  {
    label: "New business",
    items: [
      { label: "Proposals", to: "/proposals", icon: FileText },
      { label: "Underwriting", to: "/underwriting", icon: ShieldCheck },
      { label: "Policies", to: "/policies", icon: ScrollText },
    ],
  },
  {
    label: "Servicing",
    items: [
      { label: "Premium Collection", to: "/premium-collection", icon: CreditCard },
      { label: "Policy Ledger", to: "/ledger", icon: BookOpen },
      { label: "Revival Management", to: "/revival", icon: RotateCcw },
      { label: "Surrender Management", to: "/surrender", icon: HandCoins },
      { label: "Death Claims", to: "/claims", icon: HeartPulse },
    ],
  },
  {
    label: "Insights",
    items: [
      { label: "Reports & Analytics", to: "/reports", icon: BarChart3 },
      { label: "Company Profile", to: "/company-profile", icon: Building2 },
      { label: "Settings", to: "/settings", icon: Settings },
    ],
  },
];