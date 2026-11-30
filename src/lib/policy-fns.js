import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { underwrite, parseDate, toISO, addYears } from "@/lib/insurance-rules";
import {
  listAll,
  nextNumber,
  postLedger,
  syncActivePolicies,
  buildPolicyDraft,
} from "@/lib/policy-helpers";

const proposalSchema = z.object({
  proposal_date: z.string().min(10),
  applicant_name: z.string().min(2).max(120),
  gender: z.enum(["MALE", "FEMALE"]),
  date_of_birth: z.string().min(10),
  annual_income: z.coerce.number().positive().max(1000000000),
  product: z.enum(["TERM", "ENDOWMENT"]),
  sum_assured: z.coerce.number().positive().max(10000000000),
  policy_term: z.coerce.number().int().min(1).max(60),
  premium_frequency: z.enum(["YEARLY", "HALF_YEARLY", "MONTHLY"]),
  smoker: z.boolean().default(false),
  bmi: z.coerce.number().min(10).max(80),
  occupation: z.string().max(120).optional().default(""),
  occupation_class: z.enum(["1", "2", "3"]).default("1"),
  hypertension: z.boolean().default(false),
  pending_medical_test: z.boolean().default(false),
  medical_completed: z.boolean().default(false),
  remarks: z.string().max(500).optional().default(""),
});

function assertDates(proposalDate, dob) {
  const pd = parseDate(proposalDate);
  const birth = parseDate(dob);
  if (!pd) throw new Error("Proposal date is not a valid date.");
  if (!birth) throw new Error("Date of birth is not a valid date.");
  if (birth > pd) throw new Error("Date of birth cannot be after the proposal date.");
}

async function findProposal(db, id) {
  return db.entities.Proposal.get(id);
}

async function latestResult(db, proposalId) {
  const rows = await listAll(db, "UnderwritingResult", { filter: { proposal_id: proposalId } });
  return rows[0] || null;
}

export const listProposals = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      search: z.string().optional().default(""),
      product: z.string().optional().default("ALL"),
      status: z.string().optional().default("ALL"),
      from: z.string().optional().default(""),
      to: z.string().optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const rows = await listAll(db, "Proposal");
    const search = data.search.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (data.product !== "ALL" && row.product !== data.product) return false;
      if (data.status !== "ALL" && row.status !== data.status) return false;
      const date = String(row.proposal_date || "").slice(0, 10);
      if (data.from && date < data.from) return false;
      if (data.to && date > data.to) return false;
      if (!search) return true;
      return `${row.applicant_name} ${row.proposal_number} ${row.occupation}`.toLowerCase().includes(search);
    });
    return { proposals: filtered };
  });

export const createProposal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(proposalSchema)
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    assertDates(data.proposal_date, data.date_of_birth);
    const proposal_number = await nextNumber(db, "Proposal", "proposal_number", "PF-P-");
    const created = await db.entities.Proposal.create({ ...data, proposal_number, status: "PENDING" });
    return { proposal: created };
  });

export const updateProposal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(proposalSchema.extend({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const existing = await findProposal(db, data.id);
    if (existing.status === "ISSUED") throw new Error("A proposal already issued as a policy cannot be edited.");
    assertDates(data.proposal_date, data.date_of_birth);
    const { id, ...patch } = data;
    const updated = await db.entities.Proposal.update(id, { ...patch, status: "PENDING" });
    const stale = await listAll(db, "UnderwritingResult", { filter: { proposal_id: id } });
    for (const row of stale) await db.entities.UnderwritingResult.delete(row.id);
    return { proposal: updated };
  });

export const deleteProposal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const policies = await listAll(db, "Policy", { filter: { proposal_id: data.id } });
    if (policies.length > 0) throw new Error("This proposal has an issued policy and cannot be deleted.");
    const results = await listAll(db, "UnderwritingResult", { filter: { proposal_id: data.id } });
    for (const row of results) await db.entities.UnderwritingResult.delete(row.id);
    await db.entities.Proposal.delete(data.id);
    return { deleted: true };
  });

export const runUnderwriting = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ proposalId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const proposal = await findProposal(db, data.proposalId);
    if (proposal.status === "ISSUED") throw new Error("This proposal has already been issued as a policy.");

    const outcome = underwrite(proposal);
    const existing = await listAll(db, "UnderwritingResult", { filter: { proposal_id: proposal.id } });
    for (const row of existing) await db.entities.UnderwritingResult.delete(row.id);

    const result = await db.entities.UnderwritingResult.create({
      proposal_id: proposal.id,
      proposal_number: proposal.proposal_number,
      applicant_name: proposal.applicant_name,
      decided_on: toISO(new Date()),
      decision: outcome.decision,
      entry_age: outcome.entry_age,
      rating_age: outcome.rating_age,
      base_premium: outcome.base_premium,
      large_sa_discount: outcome.large_sa_discount,
      percentage_loading: outcome.percentage_loading,
      loading_amount: outcome.loading_amount,
      occupation_loading: outcome.occupation_loading,
      annual_premium: outcome.annual_premium,
      frequency_factor: outcome.frequency_factor,
      instalment_premium: outcome.instalment_premium,
      gst_rate: outcome.gst_rate,
      gst_amount: outcome.gst_amount,
      instalment_total: outcome.instalment_total,
      postpone_until: outcome.postpone_until || null,
      rule_ids: outcome.rule_ids,
      summary: outcome.summary,
    });

    await db.entities.Proposal.update(proposal.id, { status: outcome.decision });
    return { result };
  });

export const listUnderwriting = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const [proposals, results] = await Promise.all([listAll(db, "Proposal"), listAll(db, "UnderwritingResult")]);
    const issuedProposalIds = new Set((await listAll(db, "Policy")).map((p) => p.proposal_id));
    const pending = proposals.filter(
      (p) => !issuedProposalIds.has(p.id) && !["ISSUED", "DECLINE"].includes(p.status),
    );
    return { pending, results };
  });

export const issuePolicy = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ proposalId: z.string().min(1), issueDate: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const proposal = await findProposal(db, data.proposalId);
    if (!["ACCEPT", "ACCEPT_WITH_LOADING"].includes(proposal.status)) {
      throw new Error("Only accepted proposals can be issued as a policy.");
    }
    const existing = await listAll(db, "Policy", { filter: { proposal_id: proposal.id } });
    if (existing.length > 0) throw new Error("A policy has already been issued for this proposal.");

    const result = await latestResult(db, proposal.id);
    if (!result) throw new Error("Run underwriting before issuing the policy.");

    const issueDate = data.issueDate && parseDate(data.issueDate) ? data.issueDate : toISO(new Date());
    const draft = buildPolicyDraft(proposal, result, issueDate);
    const policy_number = await nextNumber(db, "Policy", "policy_number", "PF-L-");
    const policy = await db.entities.Policy.create({ ...draft, policy_number });

    await postLedger(db, policy, {
      posting_date: issueDate,
      event: "ISSUE",
      amount: 0,
      state_after: "ISSUED",
      description: `Policy issued for ${proposal.proposal_number} with sum assured ₹${Number(proposal.sum_assured).toLocaleString("en-IN")}.`,
    });

    await db.entities.Proposal.update(proposal.id, { status: "ISSUED" });
    return { policy };
  });

export const listPolicies = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      search: z.string().optional().default(""),
      product: z.string().optional().default("ALL"),
      status: z.string().optional().default("ALL"),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const today = toISO(new Date());
    const synced = await syncActivePolicies(db, today);
    const search = data.search.trim().toLowerCase();
    const policies = synced
      .filter((row) => {
        if (data.product !== "ALL" && row.product !== data.product) return false;
        if (data.status !== "ALL" && row.status !== data.status) return false;
        if (!search) return true;
        return `${row.applicant_name} ${row.policy_number}`.toLowerCase().includes(search);
      })
      .sort((a, b) => String(b.issue_date).localeCompare(String(a.issue_date)));
    return { policies };
  });

export const getPolicy = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ policyId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const policy = await db.entities.Policy.get(data.policyId);
    const [payments, ledger, revivals, surrenders, claims] = await Promise.all([
      listAll(db, "PremiumPayment", { filter: { policy_id: policy.id } }),
      listAll(db, "PolicyLedger", { filter: { policy_id: policy.id } }),
      listAll(db, "RevivalRequest", { filter: { policy_id: policy.id } }),
      listAll(db, "SurrenderRequest", { filter: { policy_id: policy.id } }),
      listAll(db, "DeathClaim", { filter: { policy_id: policy.id } }),
    ]);
    const proposal = policy.proposal_id ? await db.entities.Proposal.get(policy.proposal_id).catch(() => null) : null;
    return {
      policy,
      proposal,
      payments: payments.sort((a, b) => Number(a.instalment_number) - Number(b.instalment_number)),
      ledger: ledger.sort((a, b) => String(a.posting_date).localeCompare(String(b.posting_date))),
      revivals,
      surrenders,
      claims,
      maturityPreview: toISO(addYears(new Date(`${policy.issue_date}T00:00:00Z`), Number(policy.policy_term))),
    };
  });