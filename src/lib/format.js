const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const plainFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function inr(value) {
  const n = Number(value);
  return inrFormatter.format(Number.isFinite(n) ? n : 0);
}

export function num(value) {
  const n = Number(value);
  return plainFormatter.format(Number.isFinite(n) ? n : 0);
}

export function compactInr(value) {
  const n = Number(value) || 0;
  if (Math.abs(n) >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (Math.abs(n) >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  if (Math.abs(n) >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n.toFixed(0)}`;
}

export function fmtDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

export function fmtDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return `${fmtDate(value)}, ${d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  })}`;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export const PRODUCT_LABEL = { TERM: "Term", ENDOWMENT: "Endowment" };

export const FREQUENCY_LABEL = {
  YEARLY: "Yearly",
  HALF_YEARLY: "Half-Yearly",
  MONTHLY: "Monthly",
};

export const STATUS_LABEL = {
  PENDING: "Pending",
  ACCEPT: "Accepted",
  ACCEPT_WITH_LOADING: "Accepted with loading",
  POSTPONE: "Postponed",
  DECLINE: "Declined",
  ISSUED: "Issued",
  IN_GRACE: "In grace period",
  LAPSED: "Lapsed",
  PAID_UP: "Paid-up",
  REVIVED: "Revived",
  SURRENDERED: "Surrendered",
  CLAIMED: "Claimed",
  MATURED: "Matured",
  APPROVED: "Approved",
  ADMITTED: "Admitted",
  REJECTED: "Rejected",
  PROCESSED: "Processed",
  ISSUE: "Policy issued",
  PREMIUM: "Premium received",
  GRACE_START: "Grace period started",
  LAPSE: "Policy lapsed",
  PAID_UP: "Converted to paid-up",
  REVIVAL: "Policy revived",
  SURRENDER: "Surrender settled",
  DEATH_CLAIM: "Death claim settled",
  MATURITY: "Policy matured",
};

export function statusLabel(value) {
  return STATUS_LABEL[value] || value || "—";
}

export function downloadCsv(filename, rows) {
  const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}