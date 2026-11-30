import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  addMonths,
  countDueInstalments,
  deathClaimQuote,
  frequencyOf,
  gstRateFor,
  graceEndDate,
  parseDate,
  revivalQuote,
  round2,
  surrenderQuote,
  toISO,
} from "@/lib/insurance-rules";
import {
  applyPolicyState,
  listAll,
  nextNumber,
  outstandingForPolicy,
  postLedger,
  syncActivePolicies,
} from "@/lib/policy-helpers";

const todayISO = () => toISO(new Date());

async function policyOrThrow(db, id) {
  return db.entities.Policy.get(id);
}

/* ---------------------------------------------------------------- premium */

export const getPremiumDesk = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const today = todayISO();
    const policies = await syncActivePolicies(db, today);
    const payments = await listAll(db, "PremiumPayment");
    return {
      policies: policies.filter((p) => !["SURRENDERED", "CLAIMED", "MATURED"].includes(p.status)),
      payments: payments
        .sort((a, b) => String(b.payment_date).localeCompare(String(a.payment_date)))
        .slice(0, 100),
    };
  });

export const collectPremium = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      policyId: z.string().min(1),
      paymentDate: z.string().min(10),
      instalmentNumber: z.coerce.number().int().min(1),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const today = todayISO();
    const raw = await policyOrThrow(db, data.policyId);
    const policy = await applyPolicyState(db, raw, today);

    if (!["ISSUED", "REVIVED", "IN_GRACE"].includes(policy.status)) {
      throw new Error(`Premium cannot be posted because the policy is ${policy.status.toLowerCase()}.`);
    }

    const paymentDate = parseDate(data.paymentDate);
    if (!paymentDate) throw new Error("Payment date is not valid.");
    if (paymentDate < parseDate(policy.issue_date)) throw new Error("Payment date cannot precede the policy issue date.");

    const paid = Number(policy.instalments_paid) || 0;
    const total = Number(policy.total_instalments) || 0;
    if (paid >= total) throw new Error("All instalments for this policy have already been received.");

    const nextInstalment = paid + 1;
    if (data.instalmentNumber !== nextInstalment) {
      throw new Error(`Instalment ${data.instalmentNumber} cannot be posted. The next outstanding instalment is ${nextInstalment}.`);
    }

    const existing = await listAll(db, "PremiumPayment", { filter: { policy_id: policy.id } });
    if (existing.some((row) => Number(row.instalment_number) === data.instalmentNumber)) {
      throw new Error(`Instalment ${data.instalmentNumber} has already been receipted for this policy.`);
    }

    const graceEnd = graceEndDate(policy.next_due_date, policy.premium_frequency);
    if (graceEnd && paymentDate > graceEnd) {
      throw new Error(`The grace period for this instalment ended on ${toISO(graceEnd)}. The policy must be revived before further premiums can be posted.`);
    }

    const freq = frequencyOf(policy.premium_frequency);
    const policyYear = Math.floor(paid / freq.perYear) + 1;
    const gstRate = gstRateFor(policy.product, policyYear);
    const premium = round2(Number(policy.instalment_premium) || 0);
    const gst = round2((premium * gstRate) / 100);
    const amount = round2(premium + gst);

    const receipt_number = await nextNumber(db, "PremiumPayment", "receipt_number", "PF-R-");
    const payment = await db.entities.PremiumPayment.create({
      policy_id: policy.id,
      policy_number: policy.policy_number,
      applicant_name: policy.applicant_name,
      payment_date: data.paymentDate,
      instalment_number: data.instalmentNumber,
      policy_year: policyYear,
      premium_amount: premium,
      gst_amount: gst,
      total_amount: amount,
      receipt_number,
      status: "PAID",
    });

    const newPaid = paid + 1;
    const nextDue = toISO(addMonths(new Date(`${policy.issue_date}T00:00:00Z`), freq.months * newPaid));
    const updated = await db.entities.Policy.update(policy.id, {
      instalments_paid: newPaid,
      next_due_date: nextDue,
      status: "ISSUED",
      lapse_date: null,
      first_unpaid_due_date: null,
      paid_up_sum_assured: 0,
      premiums_paid_total: round2((Number(policy.premiums_paid_total) || 0) + premium),
      gst_paid_total: round2((Number(policy.gst_paid_total) || 0) + gst),
    });

    await postLedger(db, policy, {
      posting_date: data.paymentDate,
      event: "PREMIUM",
      instalment_number: data.instalmentNumber,
      premium,
      gst,
      amount,
      state_after: "ISSUED",
      description: `Instalment ${data.instalmentNumber} of ${total} received against receipt ${receipt_number}.`,
    });

    return { payment, policy: updated, receipt_number, amount };
  });

/* ----------------------------------------------------------------- ledger */

export const getLedger = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      search: z.string().optional().default(""),
      event: z.string().optional().default("ALL"),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const rows = await listAll(db, "PolicyLedger");
    const search = data.search.trim().toLowerCase();
    const entries = rows
      .filter((row) => {
        if (data.event !== "ALL" && row.event !== data.event) return false;
        if (!search) return true;
        return `${row.policy_number} ${row.applicant_name} ${row.description}`.toLowerCase().includes(search);
      })
      .sort((a, b) => {
        const byDate = String(b.posting_date).localeCompare(String(a.posting_date));
        return byDate !== 0 ? byDate : String(b.created_date).localeCompare(String(a.created_date));
      });
    return { entries };
  });

/* ---------------------------------------------------------------- revival */

export const getRevivalDesk = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const today = todayISO();
    const policies = await syncActivePolicies(db, today);
    const requests = await listAll(db, "RevivalRequest");
    return {
      policies: policies.filter((p) => ["LAPSED", "PAID_UP"].includes(p.status)),
      requests: requests.sort((a, b) => String(b.request_date).localeCompare(String(a.request_date))),
    };
  });

export const createRevival = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      policyId: z.string().min(1),
      requestDate: z.string().min(10),
      medicalAdverse: z.boolean().default(false),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const policy = await policyOrThrow(db, data.policyId);
    if (!["LAPSED", "PAID_UP"].includes(policy.status)) {
      throw new Error("Only lapsed or paid-up policies can be revived.");
    }
    if (!parseDate(data.requestDate)) throw new Error("Revival request date is not valid.");

    const quote = revivalQuote(policy, data.requestDate);
    if (!quote.valid) throw new Error(quote.message);

    const decision = data.medicalAdverse ? "DECLINED" : "APPROVED";
    const request = await db.entities.RevivalRequest.create({
      policy_id: policy.id,
      policy_number: policy.policy_number,
      applicant_name: policy.applicant_name,
      lapse_date: policy.lapse_date || policy.first_unpaid_due_date || null,
      request_date: data.requestDate,
      outstanding_instalments: quote.outstanding_instalments,
      arrears: quote.arrears,
      gst_amount: quote.gst_amount,
      interest: quote.interest,
      total_amount: quote.total_amount,
      medical_required: quote.medical_required,
      medical_adverse: data.medicalAdverse,
      decision,
      rule_ids: quote.rule_ids,
      remarks: data.medicalAdverse
        ? "Fresh medical questionnaire disclosed adverse findings, so revival is declined."
        : quote.message,
    });

    if (decision === "DECLINED") {
      return { request, policy, quote, revived: false };
    }

    const newPaid = (Number(policy.instalments_paid) || 0) + quote.outstanding_instalments;
    const updated = await db.entities.Policy.update(policy.id, {
      status: "ISSUED",
      instalments_paid: newPaid,
      next_due_date: quote.next_due_date,
      lapse_date: null,
      first_unpaid_due_date: null,
      paid_up_sum_assured: 0,
      last_revival_date: data.requestDate,
      premiums_paid_total: round2((Number(policy.premiums_paid_total) || 0) + quote.arrears),
      gst_paid_total: round2((Number(policy.gst_paid_total) || 0) + quote.gst_amount),
    });

    await postLedger(db, policy, {
      posting_date: data.requestDate,
      event: "REVIVAL",
      premium: quote.arrears,
      gst: quote.gst_amount,
      interest: quote.interest,
      amount: quote.total_amount,
      state_after: "ISSUED",
      description: `Policy revived: ${quote.outstanding_instalments} outstanding instalments settled with 9% simple interest.`,
    });

    return { request, policy: updated, quote, revived: true };
  });

/* -------------------------------------------------------------- surrender */

export const getSurrenderDesk = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const policies = await syncActivePolicies(db, todayISO());
    const requests = await listAll(db, "SurrenderRequest");
    return {
      policies: policies.filter(
        (p) => p.product === "ENDOWMENT" && !["SURRENDERED", "CLAIMED", "MATURED"].includes(p.status),
      ),
      requests: requests.sort((a, b) => String(b.request_date).localeCompare(String(a.request_date))),
    };
  });

export const createSurrender = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ policyId: z.string().min(1), requestDate: z.string().min(10) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const policy = await policyOrThrow(db, data.policyId);
    if (policy.product !== "ENDOWMENT") {
      throw new Error("Guaranteed surrender value is available on endowment policies only.");
    }
    if (["SURRENDERED", "CLAIMED", "MATURED"].includes(policy.status)) {
      throw new Error(`A ${policy.status.toLowerCase()} policy cannot be surrendered.`);
    }
    if (!parseDate(data.requestDate)) throw new Error("Surrender request date is not valid.");

    const quote = surrenderQuote(policy, data.requestDate);
    const request = await db.entities.SurrenderRequest.create({
      policy_id: policy.id,
      policy_number: policy.policy_number,
      applicant_name: policy.applicant_name,
      request_date: data.requestDate,
      years_in_force: quote.years_in_force,
      premiums_paid: quote.premiums_paid,
      eligible_premium: quote.eligible_premium,
      percentage: quote.percentage,
      guaranteed_value: quote.guaranteed_value,
      deductions: quote.deductions,
      final_payout: quote.final_payout,
      decision: "PROCESSED",
      rule_ids: quote.rule_ids,
      remarks: quote.message,
    });

    const updated = await db.entities.Policy.update(policy.id, {
      status: "SURRENDERED",
      surrender_date: data.requestDate,
    });

    await postLedger(db, policy, {
      posting_date: data.requestDate,
      event: "SURRENDER",
      amount: quote.final_payout,
      state_after: "SURRENDERED",
      description: `Guaranteed surrender value at ${quote.percentage}% of eligible premiums settled.`,
    });

    return { request, policy: updated, quote };
  });

/* ----------------------------------------------------------------- claims */

export const getClaimDesk = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const policies = await syncActivePolicies(db, todayISO());
    const claims = await listAll(db, "DeathClaim");
    return {
      policies: policies.filter((p) => !["SURRENDERED", "CLAIMED", "MATURED"].includes(p.status)),
      claims: claims.sort((a, b) => String(b.death_date).localeCompare(String(a.death_date))),
    };
  });

export const createClaim = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      policyId: z.string().min(1),
      deathDate: z.string().min(10),
      cause: z.enum(["ACCIDENT", "NATURAL", "SUICIDE"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const raw = await policyOrThrow(db, data.policyId);
    const policy = await applyPolicyState(db, raw, todayISO());
    if (!parseDate(data.deathDate)) throw new Error("Death date is not valid.");

    const quote = deathClaimQuote(policy, data.deathDate, data.cause);
    const claim = await db.entities.DeathClaim.create({
      policy_id: policy.id,
      policy_number: policy.policy_number,
      applicant_name: policy.applicant_name,
      death_date: data.deathDate,
      cause: data.cause,
      status_at_death: quote.status_at_death,
      decision: quote.decision,
      rule_ids: quote.rule_ids,
      sum_assured: quote.sum_assured,
      premium_deduction: quote.premium_deduction,
      net_settlement: quote.net_settlement,
      remarks: quote.remarks,
    });

    let updated = policy;
    if (quote.decision === "ADMITTED") {
      updated = await db.entities.Policy.update(policy.id, {
        status: "CLAIMED",
        claim_date: data.deathDate,
      });
      await postLedger(db, policy, {
        posting_date: data.deathDate,
        event: "DEATH_CLAIM",
        amount: quote.net_settlement,
        state_after: "CLAIMED",
        description: `Death claim admitted (${data.cause.toLowerCase()}) with a net settlement of ₹${quote.net_settlement.toLocaleString("en-IN")}.`,
      });
    }

    return { claim, policy: updated, quote };
  });

/* -------------------------------------------------------------- dashboard */

function monthBuckets(today, count = 6) {
  const base = new Date(`${today}T00:00:00Z`);
  const buckets = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = addMonths(new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), 1)), -i);
    buckets.push({
      key: toISO(d).slice(0, 7),
      label: d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" }),
    });
  }
  return buckets;
}

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const today = todayISO();
    const policies = await syncActivePolicies(db, today);
    const [proposals, results, payments, revivals, claims] = await Promise.all([
      listAll(db, "Proposal"),
      listAll(db, "UnderwritingResult"),
      listAll(db, "PremiumPayment"),
      listAll(db, "RevivalRequest"),
      listAll(db, "DeathClaim"),
    ]);

    const sum = (rows, field) => round2(rows.reduce((total, row) => total + (Number(row[field]) || 0), 0));
    const outstanding = round2(policies.reduce((total, p) => total + outstandingForPolicy(p, today).amount, 0));

    const metrics = {
      totalProposals: proposals.length,
      approvedProposals: proposals.filter((p) => ["ACCEPT", "ACCEPT_WITH_LOADING", "ISSUED"].includes(p.status)).length,
      rejectedProposals: proposals.filter((p) => p.status === "DECLINE").length,
      pendingUnderwriting: proposals.filter((p) => ["PENDING", "POSTPONE"].includes(p.status)).length,
      totalPolicies: policies.length,
      activePolicies: policies.filter((p) => ["ISSUED", "REVIVED", "IN_GRACE"].includes(p.status)).length,
      inGrace: policies.filter((p) => p.status === "IN_GRACE").length,
      lapsedPolicies: policies.filter((p) => p.status === "LAPSED").length,
      paidUpPolicies: policies.filter((p) => p.status === "PAID_UP").length,
      premiumCollected: sum(payments, "total_amount"),
      outstandingPremium: outstanding,
      revivedPolicies: revivals.filter((r) => r.decision === "APPROVED").length,
      surrenderedPolicies: policies.filter((p) => p.status === "SURRENDERED").length,
      deathClaims: claims.filter((c) => c.decision === "ADMITTED").length,
    };

    const buckets = monthBuckets(today);
    const premiumByMonth = buckets.map((bucket) => ({
      month: bucket.label,
      premium: sum(payments.filter((p) => String(p.payment_date).startsWith(bucket.key)), "total_amount"),
    }));
    const issuanceByMonth = buckets.map((bucket) => ({
      month: bucket.label,
      policies: policies.filter((p) => String(p.issue_date).startsWith(bucket.key)).length,
    }));

    const decisionOrder = ["ACCEPT", "ACCEPT_WITH_LOADING", "POSTPONE", "DECLINE"];
    const decisionLabels = { ACCEPT: "Accepted", ACCEPT_WITH_LOADING: "Loaded", POSTPONE: "Postponed", DECLINE: "Declined" };
    const decisions = decisionOrder
      .map((key) => ({ name: decisionLabels[key], value: results.filter((r) => r.decision === key).length }))
      .filter((row) => row.value > 0);

    const statusOrder = ["ISSUED", "IN_GRACE", "LAPSED", "PAID_UP", "REVIVED", "SURRENDERED", "CLAIMED", "MATURED"];
    const statuses = statusOrder
      .map((key) => ({ name: key.replace("_", " ").toLowerCase(), value: policies.filter((p) => p.status === key).length }))
      .filter((row) => row.value > 0);

    const products = ["TERM", "ENDOWMENT"]
      .map((key) => ({ name: key === "TERM" ? "Term" : "Endowment", policies: policies.filter((p) => p.product === key).length }))
      .filter((row) => row.policies > 0);

    const byDateDesc = (field) => (a, b) => String(b[field]).localeCompare(String(a[field]));
    const hasPayments = payments.some((p) => Number(p.total_amount) > 0);

    return {
      metrics,
      charts: {
        monthlyPremium: hasPayments ? premiumByMonth : [],
        issuanceTrend: policies.length > 0 ? issuanceByMonth : [],
        underwritingDecisions: decisions,
        statusDistribution: statuses,
        productDistribution: products,
      },
      activity: {
        recentProposals: [...proposals].sort(byDateDesc("created_date")).slice(0, 5),
        recentPolicies: [...policies].sort(byDateDesc("created_date")).slice(0, 5),
        recentPayments: [...payments].sort(byDateDesc("payment_date")).slice(0, 5),
        recentRevivals: [...revivals].sort(byDateDesc("request_date")).slice(0, 5),
        recentClaims: [...claims].sort(byDateDesc("death_date")).slice(0, 5),
      },
    };
  });

/* ---------------------------------------------------------------- reports */

export const REPORT_TYPES = [
  "underwriting",
  "policies",
  "premium",
  "outstanding",
  "lapsed",
  "paid_up",
  "revivals",
  "surrenders",
  "claims",
];

export const getReport = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ type: z.enum(REPORT_TYPES) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const today = todayISO();

    if (data.type === "underwriting") {
      const rows = await listAll(db, "UnderwritingResult");
      return {
        title: "Underwriting decisions",
        headers: ["Proposal No", "Applicant", "Decision", "Entry age", "Rating age", "Annual premium", "Instalment", "Decided on", "Rule IDs"],
        rows: rows.map((r) => [
          r.proposal_number, r.applicant_name, r.decision, r.entry_age, r.rating_age,
          r.annual_premium, r.instalment_premium, r.decided_on, (r.rule_ids || []).join(" "),
        ]),
      };
    }

    const policies = await listAll(db, "Policy");

    if (data.type === "policies") {
      return {
        title: "Issued policies",
        headers: ["Policy No", "Applicant", "Product", "Sum assured", "Term", "Frequency", "Issue date", "Maturity date", "Status"],
        rows: policies.map((p) => [
          p.policy_number, p.applicant_name, p.product, p.sum_assured, p.policy_term,
          p.premium_frequency, p.issue_date, p.maturity_date, p.status,
        ]),
      };
    }

    if (data.type === "premium") {
      const payments = await listAll(db, "PremiumPayment");
      return {
        title: "Premium collections",
        headers: ["Receipt No", "Policy No", "Applicant", "Payment date", "Instalment", "Policy year", "Premium", "GST", "Total"],
        rows: payments.map((p) => [
          p.receipt_number, p.policy_number, p.applicant_name, p.payment_date, p.instalment_number,
          p.policy_year, p.premium_amount, p.gst_amount, p.total_amount,
        ]),
      };
    }

    if (data.type === "outstanding") {
      return {
        title: "Outstanding premiums",
        headers: ["Policy No", "Applicant", "Next due date", "Instalments due", "Outstanding amount", "Status"],
        rows: policies
          .filter((p) => !["SURRENDERED", "CLAIMED", "MATURED"].includes(p.status))
          .map((p) => {
            const due = outstandingForPolicy(p, today);
            return [p.policy_number, p.applicant_name, p.next_due_date, due.count, due.amount, p.status];
          })
          .filter((row) => Number(row[3]) > 0),
      };
    }

    if (data.type === "lapsed") {
      return {
        title: "Lapsed policies",
        headers: ["Policy No", "Applicant", "Lapse date", "Instalments paid", "Sum assured", "Product"],
        rows: policies
          .filter((p) => p.status === "LAPSED")
          .map((p) => [p.policy_number, p.applicant_name, p.lapse_date, p.instalments_paid, p.sum_assured, p.product]),
      };
    }

    if (data.type === "paid_up") {
      return {
        title: "Paid-up policies",
        headers: ["Policy No", "Applicant", "Sum assured", "Instalments paid", "Total instalments", "Paid-up sum assured"],
        rows: policies
          .filter((p) => p.status === "PAID_UP")
          .map((p) => [p.policy_number, p.applicant_name, p.sum_assured, p.instalments_paid, p.total_instalments, p.paid_up_sum_assured]),
      };
    }

    if (data.type === "revivals") {
      const rows = await listAll(db, "RevivalRequest");
      return {
        title: "Revivals",
        headers: ["Policy No", "Applicant", "Request date", "Outstanding instalments", "Arrears", "Interest", "Total", "Decision"],
        rows: rows.map((r) => [
          r.policy_number, r.applicant_name, r.request_date, r.outstanding_instalments,
          r.arrears, r.interest, r.total_amount, r.decision,
        ]),
      };
    }

    if (data.type === "surrenders") {
      const rows = await listAll(db, "SurrenderRequest");
      return {
        title: "Surrenders",
        headers: ["Policy No", "Applicant", "Request date", "Years in force", "Eligible premium", "Percentage", "Final payout"],
        rows: rows.map((r) => [
          r.policy_number, r.applicant_name, r.request_date, r.years_in_force,
          r.eligible_premium, r.percentage, r.final_payout,
        ]),
      };
    }

    const claims = await listAll(db, "DeathClaim");
    return {
      title: "Death claims",
      headers: ["Policy No", "Applicant", "Death date", "Cause", "Status at death", "Decision", "Sum assured", "Deduction", "Net settlement"],
      rows: claims.map((c) => [
        c.policy_number, c.applicant_name, c.death_date, c.cause, c.status_at_death,
        c.decision, c.sum_assured, c.premium_deduction, c.net_settlement,
      ]),
    };
  });

/* ------------------------------------------------------- policy utilities */

export const getPremiumQuote = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ policyId: z.string().min(1), asOf: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const policy = await policyOrThrow(db, data.policyId);
    const asOf = data.asOf || todayISO();
    const remaining = Math.max(0, (Number(policy.total_instalments) || 0) - (Number(policy.instalments_paid) || 0));
    const due = Math.min(remaining, countDueInstalments(policy.next_due_date, asOf, policy.premium_frequency));
    return { due, remaining, next_due_date: policy.next_due_date };
  });